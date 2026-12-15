import { buildASTSchema, parse, print, validate, type ASTNode } from 'graphql';
import { describe, expect, test } from 'vitest';
import { composeServices } from '@theguild/federation-composition';
import { createAnonymizer, generateKey } from './anonymize-graphql';

const KEY = 'a'.repeat(64);

const products = /* GraphQL */ `
  extend schema
    @link(
      url: "https://specs.apollo.dev/federation/v2.9"
      import: [
        "@key"
        "@shareable"
        { name: "@provides", as: "@prov" }
        "@external"
        "@tag"
        "@inaccessible"
        "@requiresScopes"
        "@listSize"
        "@cost"
        "@composeDirective"
      ]
    )
    @link(url: "https://myspecs.dev/audit/v1.0", import: ["@audit"])
    @composeDirective(name: "@audit")

  directive @audit(reason: String) on FIELD_DEFINITION

  "A node"
  interface Node {
    id: ID!
  }

  type Product implements Node @key(fields: "id") @key(fields: "sku pkg { id }") {
    id: ID!
    sku: String!
    pkg: Pkg!
    name: String @tag(name: "public") @audit(reason: "pii")
    reviews(first: Int = 10, filter: ReviewFilter): [Review!]!
      @listSize(slicingArguments: ["first"])
      @cost(weight: 3)
    weight: Int
    status: Status @requiresScopes(scopes: [["read:product"]])
    legacyCode: String @deprecated(reason: "use sku")
  }

  type Pkg {
    id: ID!
  }

  enum Status {
    ACTIVE
    ARCHIVED @inaccessible
  }

  input ReviewFilter {
    minRating: Int = 3
    status: Status = ACTIVE
  }

  type Review @key(fields: "id") {
    id: ID!
    rating: Int!
    author: User @prov(fields: "nick")
  }

  type User @key(fields: "id") {
    id: ID!
    name: String
    nick: String @external
  }

  type Query {
    products(status: Status): [Product!]!
    node(id: ID!): Node
  }
`;

const users = /* GraphQL */ `
  extend schema
    @link(
      url: "https://specs.apollo.dev/federation/v2.9"
      import: ["@key", "@override", "@requires", "@external", "@shareable"]
    )

  type User @key(fields: "id") {
    id: ID!
    name: String @override(from: "products-v2", label: "percent(10)")
    nick: String @shareable
  }

  type Product @key(fields: "id") {
    id: ID!
    weight: Int @external
    shipping: Int @requires(fields: "weight")
  }

  type Query {
    me: User
  }
`;

const contextA = /* GraphQL */ `
  extend schema
    @link(
      url: "https://specs.apollo.dev/federation/v2.8"
      import: ["@key", "@context", "@fromContext"]
    )

  type Org @key(fields: "id") @context(name: "orgCtx") {
    id: ID!
    currency: String!
    members: [Member!]!
  }

  type Member @key(fields: "id") {
    id: ID!
    salary(currency: String @fromContext(field: "$orgCtx { currency }")): Int
  }

  union SearchResult = Org | Member

  type Query {
    org: Org
  }
`;

const contextB = /* GraphQL */ `
  extend schema @link(url: "https://specs.apollo.dev/federation/v2.8", import: ["@key"])

  type Member @key(fields: "id") {
    id: ID!
    nick: String
  }

  union SearchResult = Member
`;

interface Subgraph {
  name: string;
  url: string;
  sdl: string;
}

function compose(subgraphs: Subgraph[]) {
  const result = composeServices(
    subgraphs.map(s => ({ name: s.name, url: s.url, typeDefs: parse(s.sdl) })),
  );
  if (result.errors?.length) throw new Error(result.errors.map(e => e.message).join('\n'));
  if (!result.supergraphSdl) throw new Error('Composition produced no supergraph');
  return result.supergraphSdl;
}

/** Order-insensitive, formatting-insensitive form of a supergraph. */
function normalize(sdl: string) {
  const byPrint = (a: ASTNode, b: ASTNode) => print(a).localeCompare(print(b));
  const sortLists = <T extends ASTNode>(node: T): T => {
    const copy: Record<string, unknown> = { ...node };
    for (const key of ['directives', 'interfaces', 'types', 'values', 'fields']) {
      const list = copy[key];
      if (Array.isArray(list)) copy[key] = list.map(sortLists).sort(byPrint);
    }
    return copy as T;
  };
  const doc = parse(sdl, { noLocation: true });
  return print({ ...doc, definitions: doc.definitions.map(sortLists).sort(byPrint) });
}

/** Anonymizing the supergraph equals composing the anonymized subgraphs. */
function expectCompositionRoundTrip(subgraphs: Subgraph[]) {
  const anon = createAnonymizer({ key: KEY });
  const anonymizedSupergraph = anon.supergraph(compose(subgraphs));
  const composedFromAnonymized = compose(
    subgraphs.map(s => {
      const anonymized = anon.subgraph(s);
      return { ...anonymized, url: anonymized.url ?? '' };
    }),
  );
  expect(normalize(anonymizedSupergraph)).toEqual(normalize(composedFromAnonymized));
  return { anon, anonymizedSupergraph };
}

const mainSubgraphs: Subgraph[] = [
  { name: 'products-v2', url: 'http://products:4000/graphql', sdl: products },
  { name: 'users', url: 'http://users:4000/graphql', sdl: users },
];

describe('anonymize-graphql', () => {
  test('anonymized subgraphs compose into the anonymized supergraph', () => {
    const { anonymizedSupergraph } = expectCompositionRoundTrip(mainSubgraphs);

    for (const leaked of [
      'Product',
      'Review',
      'User',
      'products-v2',
      'PRODUCTS_V2',
      'USERS',
      'sku',
      'shipping',
      'rating',
      'ACTIVE',
      'audit',
      'myspecs',
      'read:product',
      'public',
      'use sku',
      'A node',
      'http://products',
    ]) {
      expect(anonymizedSupergraph).not.toContain(leaked);
    }
    // Specs, built-ins and root types are kept.
    expect(anonymizedSupergraph).toContain('@join__field(');
    expect(anonymizedSupergraph).toContain('type Query');
    expect(anonymizedSupergraph).toContain('overrideLabel: "percent(10)"');
    expect(anonymizedSupergraph).toContain('@cost(weight: 3)');
  });

  test('subgraph names on verbatim types are anonymized', () => {
    const fieldSetSubgraph = (name: string, type: string) => ({
      name,
      url: `http://${name}:4000/graphql`,
      sdl: /* GraphQL */ `
        extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])
        scalar FieldSet
        type ${type} @key(fields: "id") {
          id: ID!
        }
        type Query {
          ${type.toLowerCase()}: ${type}
        }
      `,
    });
    const { anonymizedSupergraph } = expectCompositionRoundTrip([
      fieldSetSubgraph('advice', 'Advice'),
      fieldSetSubgraph('billing-info', 'Billing'),
    ]);
    expect(anonymizedSupergraph).toMatch(/scalar FieldSet @join__type\(graph: SUBGRAPH_/);
    for (const leaked of ['ADVICE', 'BILLING_INFO', 'billing-info']) {
      expect(anonymizedSupergraph).not.toContain(leaked);
    }
  });

  test('contexts round-trip through composition', () => {
    const { anonymizedSupergraph } = expectCompositionRoundTrip([
      { name: 'a', url: 'http://a', sdl: contextA },
      { name: 'b', url: 'http://b', sdl: contextB },
    ]);
    expect(anonymizedSupergraph).not.toContain('orgCtx');
    expect(anonymizedSupergraph).not.toContain('currency');
  });

  test('operations stay valid against the anonymized supergraph', () => {
    const { anon, anonymizedSupergraph } = expectCompositionRoundTrip(mainSubgraphs);
    const schema = buildASTSchema(parse(anonymizedSupergraph), { assumeValidSDL: true });
    const operation = /* GraphQL */ `
      query ProductPage($status: Status = ACTIVE, $first: Int, $filter: ReviewFilter) {
        products(status: $status) {
          ...ProductFields
          sku: id
          reviews(first: $first, filter: $filter) {
            rating
            author {
              __typename
              name
              nick
            }
          }
        }
        archived: products(status: ARCHIVED) {
          id
        }
        node(id: "Product:1") {
          ... on Product {
            weight
            shipping
          }
        }
        me {
          id
        }
        __type(name: "Product") {
          name
          fields {
            name
          }
        }
      }

      fragment ProductFields on Product {
        id
        name
        topReviews: reviews(filter: { minRating: 4, status: ACTIVE }) {
          id
        }
      }
    `;
    const original = buildASTSchema(parse(compose(mainSubgraphs)), { assumeValidSDL: true });
    expect(validate(original, parse(operation))).toEqual([]);

    const anonymized = anon.operation(operation);

    expect(validate(schema, parse(anonymized))).toEqual([]);
    for (const leaked of [
      'Product',
      'reviews',
      'rating',
      'ACTIVE',
      'minRating',
      'status',
      '"Product:1"',
    ]) {
      expect(anonymized).not.toContain(leaked);
    }
    // introspection is kept, only the type name argument is mapped
    expect(anonymized).toContain(`__type(name: "${anon.name('type', 'Product')}")`);
    expect(anonymized).toMatch(/fields \{\s+name\s+\}/);
  });

  test('query plan fetches use the anonymized subgraph names', () => {
    const anon = createAnonymizer({ key: KEY });
    const fetch = anon.operation(/* GraphQL */ `
      query ($representations: [_Any!]!) {
        _entities(representations: $representations) {
          ... on Product {
            shipping
          }
        }
      }
    `);
    const subgraph = anon.subgraph(mainSubgraphs[1]!);
    const productType = anon.name('type', 'Product');
    const shipping = anon.name('field', 'shipping');

    expect(fetch).toContain('[_Any!]!');
    expect(fetch).toContain('_entities(representations: ');
    expect(fetch).toContain(`... on ${productType}`);
    expect(subgraph.sdl).toContain(`type ${productType}`);
    expect(subgraph.sdl).toContain(
      `${shipping}: Int @requires(fields: "${anon.name('field', 'weight')}")`,
    );
  });

  test('variables are anonymized with the original schema', () => {
    const anon = createAnonymizer({ key: KEY });
    const supergraph = compose(mainSubgraphs);
    const operation = /* GraphQL */ `
      query ($status: Status, $first: Int, $filter: ReviewFilter, $id: ID!) {
        node(id: $id) {
          id
        }
        products(status: $status) {
          reviews(first: $first, filter: $filter) {
            id
          }
        }
      }
    `;
    const variables = anon.variables(
      { status: 'ARCHIVED', first: 5, filter: { minRating: 4, status: 'ACTIVE' }, id: 'Product:1' },
      operation,
      supergraph,
    );

    expect(variables).toEqual({
      [anon.name('variable', 'status')]: anon.name('enum', 'ARCHIVED'),
      [anon.name('variable', 'first')]: Number(anon.int('5')),
      [anon.name('variable', 'filter')]: {
        [anon.name('input', 'minRating')]: Number(anon.int('4')),
        [anon.name('input', 'status')]: anon.name('enum', 'ACTIVE'),
      },
      [anon.name('variable', 'id')]: anon.string('Product:1'),
    });
    // the same literal in an operation hashes to the same value
    expect(anon.operation('{ products(status: ARCHIVED) { id } }')).toContain(
      anon.name('enum', 'ARCHIVED'),
    );
  });

  test('names depend only on the key, the kind and the name', () => {
    const a = createAnonymizer({ key: KEY });
    const b = createAnonymizer({ key: KEY });
    const other = createAnonymizer({ key: generateKey() });

    expect(a.supergraph(compose(mainSubgraphs))).toEqual(b.supergraph(compose(mainSubgraphs)));
    expect(a.name('field', 'id')).toEqual(b.name('field', 'id'));
    expect(a.name('field', 'id')).not.toEqual(other.name('field', 'id'));
    expect(a.name('field', 'id')).not.toEqual(a.name('input', 'id'));
    expect(a.name('field', 'id')).toMatch(/^f_[a-z2-7]{13}$/);
    expect(a.subgraphName('products-v2')).toMatch(/^subgraph_[a-p]{16}$/);
  });

  test('usage coordinates map like the schema they belong to', () => {
    const anon = createAnonymizer({ key: KEY });
    const supergraph = compose(mainSubgraphs);
    const coordinate = anon.coordinates(supergraph);

    expect(coordinate('Query')).toEqual('Query');
    expect(coordinate('Product')).toEqual(anon.name('type', 'Product'));
    expect(coordinate('String')).toEqual('String');
    expect(coordinate('Product.reviews')).toEqual(
      `${anon.name('type', 'Product')}.${anon.name('field', 'reviews')}`,
    );
    expect(coordinate('Product.reviews.first!')).toEqual(
      `${anon.name('type', 'Product')}.${anon.name('field', 'reviews')}.${anon.name('input', 'first')}!`,
    );
    expect(coordinate('Status.ACTIVE')).toEqual(
      `${anon.name('type', 'Status')}.${anon.name('enum', 'ACTIVE')}`,
    );
    expect(coordinate('ReviewFilter.minRating!')).toEqual(
      `${anon.name('type', 'ReviewFilter')}.${anon.name('input', 'minRating')}!`,
    );
    expect(() => coordinate('Status.ACTIVE.x')).toThrow(/Invalid schema coordinate/);

    // every coordinate of the anonymized schema exists: enum values and input fields included
    const anonymized = anon.supergraph(supergraph);
    for (const c of ['Status.ACTIVE', 'ReviewFilter.minRating', 'Product.reviews']) {
      const [type, member] = coordinate(c).split('.');
      expect(anonymized).toMatch(new RegExp(`(type|enum|input) ${type} [^]*?\\b${member}\\b`));
    }
  });

  test('operations can be printed compact, like stored bodies', () => {
    const anon = createAnonymizer({ key: KEY });
    // stored bodies are normalized: literals zeroed, minified
    const body = 'query ProductPage{products(status:ACTIVE){id reviews(first:0){rating}}}';
    const compact = anon.operation(body, { compact: true });

    expect(compact).not.toContain('\n');
    expect(compact).toEqual(
      `query ${anon.name('operation', 'ProductPage')}{${anon.name('field', 'products')}(${anon.name('input', 'status')}:${anon.name('enum', 'ACTIVE')}){${anon.name('field', 'id')} ${anon.name('field', 'reviews')}(${anon.name('input', 'first')}:0){${anon.name('field', 'rating')}}}}`,
    );
  });

  test('opaque ids are keyed and stable', () => {
    const a = createAnonymizer({ key: KEY });
    const b = createAnonymizer({ key: KEY });
    const hash = 'b1946ac92492d2347c6235b4d2611184';
    expect(a.id(hash)).toEqual(b.id(hash));
    expect(a.id(hash)).toMatch(/^id_[a-z2-7]{26}$/);
    expect(a.id(hash)).not.toEqual(createAnonymizer({ key: generateKey() }).id(hash));
  });

  test('numbers can be kept', () => {
    const anon = createAnonymizer({ key: KEY, keepNumbers: true });
    expect(anon.operation('{ products { reviews(first: 10) { id } } }')).toMatch(
      /\(a_[a-z2-7]{13}: 10\)/,
    );
  });

  test('rejects invalid keys', () => {
    expect(() => createAnonymizer({ key: 'short' })).toThrow(/64 hex characters/);
    expect(() => createAnonymizer({ key: 'a'.repeat(66) })).toThrow(/64 hex characters/);
  });
});
