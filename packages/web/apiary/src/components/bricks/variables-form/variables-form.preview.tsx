import type { ReactNode } from 'react';
import { buildSchema } from 'graphql';
import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider } from '../../../state';
import { VariablesForm } from './variables-form';

export const nav: NavPath = 'Bricks/Variables Form';

const schema = buildSchema(`
  scalar Upload
  input GiftInput { wrap: Boolean, message: String }
  input OrderItemInput { upc: ID!, quantity: Int = 1, gift: GiftInput }
  input AddressInput { street: String!, city: String! }
  input OrderInput { cartId: ID!, items: [OrderItemInput!]!, shipping: AddressInput }
  input ReviewInput { upc: ID!, rating: Int!, body: String, photos: [Upload!] }
  type Product { upc: ID!, name: String }
  enum Sort { NEWEST, PRICE_UP, PRICE_DOWN }
  type Query {
    search(term: String!, sort: Sort, inStock: Boolean!, gift: GiftInput): [Product!]!
    product(upc: ID!, reviews: Int): Product
    products(upcs: [ID!]!): [Product!]!
  }
  type Mutation {
    addReview(input: ReviewInput!): Product
    placeOrder(order: OrderInput!): Product
  }
`);

const json = (value: unknown) => JSON.stringify(value, null, 2);

// Its own provider per preview, so each starts from its own operation and values.
const Framed = ({
  query,
  variables,
  children,
}: {
  query: string;
  variables?: unknown;
  children: ReactNode;
}) => (
  <div style={{ width: 460 }}>
    <ApiaryProvider
      schema={schema}
      defaultQuery={query}
      defaultVariables={variables === undefined ? undefined : json(variables)}
    >
      {children}
    </ApiaryProvider>
  </div>
);

const productQuery = `query Product($upc: ID!, $reviews: Int = 3) {
  product(upc: $upc, reviews: $reviews) {
    name
  }
}`;

export const Scalars = createPreview(() => (
  <Framed query={productQuery} variables={{ upc: 'top-1', reviews: 2 }}>
    <VariablesForm />
  </Framed>
));

const searchQuery = `query Search($term: String!, $sort: Sort, $inStock: Boolean!, $gift: GiftInput) {
  search(term: $term, sort: $sort, inStock: $inStock, gift: $gift) {
    name
  }
}`;

// An enum is picked from its values and a Boolean is a switch. A value that is none of them, here the sort
// typed in the JSON view, stays an input so it can be fixed.
export const EnumsAndBooleans = createPreview({
  label: 'Enums and Booleans',
  render: () => (
    <Framed query={searchQuery} variables={{ term: 'table', sort: 'NEWEST' }}>
      <VariablesForm />
    </Framed>
  ),
});

export const EnumValueNotInTheSchema = createPreview({
  label: 'An enum value the schema does not have',
  render: () => (
    <Framed query={searchQuery} variables={{ term: 'table', sort: 'OLDEST', inStock: true }}>
      <VariablesForm />
    </Framed>
  ),
});

export const RequiredAndEmpty = createPreview({
  label: 'A required variable is empty',
  render: () => (
    <Framed query={productQuery}>
      <VariablesForm />
    </Framed>
  ),
});

export const List = createPreview({
  label: 'A list variable',
  render: () => (
    <Framed
      query="query Products($upcs: [ID!]!) { products(upcs: $upcs) { name } }"
      variables={{ upcs: ['top-1', 'top-2', 'top-3'] }}
    >
      <VariablesForm />
    </Framed>
  ),
});

export const InputObject = createPreview({
  label: 'An input object variable',
  render: () => (
    <Framed
      query="mutation AddReview($input: ReviewInput!) { addReview(input: $input) { name } }"
      variables={{ input: { upc: 'top-1', rating: 5, body: 'Solid and easy to build.' } }}
    >
      <VariablesForm />
    </Framed>
  ),
});

export const DeeplyNested = createPreview({
  label: 'A deeply nested variable',
  render: () => (
    <Framed
      query="mutation PlaceOrder($order: OrderInput!) { placeOrder(order: $order) { name } }"
      variables={{
        order: {
          cartId: 'cart_81',
          items: [
            { upc: 'top-1', quantity: 2, gift: { wrap: true } },
            { upc: 'top-2', quantity: 1 },
          ],
        },
      }}
    >
      <VariablesForm />
    </Framed>
  ),
});

export const NoVariables = createPreview({
  label: 'No variables',
  render: () => (
    <Framed query='query { product(upc: "top-1") { name } }'>
      <VariablesForm />
    </Framed>
  ),
});
