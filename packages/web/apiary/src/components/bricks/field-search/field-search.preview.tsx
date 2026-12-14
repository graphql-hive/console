import { createPreview, type NavPath } from 'react-foundry';
import { graphiqlTestSchema } from '../../../shared';
import { ApiaryProvider } from '../../../state';
import { FieldSearch } from './field-search';

export const nav: NavPath = 'Bricks/Field Search';

const query = `query ExampleQuery {
  isTest
  test {
    id
  }
}
`;

// Open it and type "te": the picked fields come first, then the ones that can be added, then the
// ones elsewhere in the schema, which are added with the path that reaches them.
export const InAnOperation = createPreview({
  label: 'In an operation',
  render: () => (
    <ApiaryProvider connection={{ schema: graphiqlTestSchema }} defaults={{ query }}>
      <FieldSearch />
    </ApiaryProvider>
  ),
});
