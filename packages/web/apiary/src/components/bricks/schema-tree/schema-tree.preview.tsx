import type { GraphQLSchema } from 'graphql';
import { createPreview, type NavPath } from 'react-foundry';
import {
  deepTestSchema,
  enterpriseTestSchema,
  graphiqlTestSchema,
  performanceTestSchema,
  veterinaryOfficeSchema,
} from '../../../shared';
import { ApiaryProvider } from '../../../state';
import { demoSchema } from '../../../testing/demo';
import { SchemaTree } from './schema-tree';

export const nav: NavPath = 'Bricks/Schema Tree';

// Each preview gets its own provider so switching between them does not leave
// the previous schema in shared state.
const withSchema = (schema: GraphQLSchema) => () => (
  <ApiaryProvider connection={{ schema }}>
    <SchemaTree />
  </ApiaryProvider>
);

// The demo project's schema. The ones after it are test schemas, each for a case of its own.
export const Storefront = createPreview({
  label: 'Storefront',
  render: withSchema(demoSchema),
});

export const EnterpriseTestSchema = createPreview({
  label: 'Enterprise Test Schema',
  render: withSchema(enterpriseTestSchema),
});

export const GraphiqlTestSchema = createPreview({
  label: 'GraphiQL Test Schema',
  render: withSchema(graphiqlTestSchema),
});

export const VeterinaryOfficeTestSchema = createPreview({
  label: 'Veterinary Office Test Schema',
  render: withSchema(veterinaryOfficeSchema),
});

export const PerformanceTestSchema = createPreview({
  label: 'Performance Test Schema',
  render: withSchema(performanceTestSchema),
});

// The depth counterpart to the performance schema: small type set, cyclic, so
// expansion never bottoms out.
export const DeepTestSchema = createPreview({
  label: 'Deep Test Schema',
  render: withSchema(deepTestSchema),
});
