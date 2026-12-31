import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider } from '../../../state';
import { demoSchema, demoSearch } from '../../../testing/demo';
import { FieldSearch } from './field-search';

export const nav: NavPath = 'Bricks/Field Search';

// Open it and type "re": the picked fields come first, then the ones that can be added, then the
// ones elsewhere in the schema, which are added with the path that reaches them.
export const InAnOperation = createPreview({
  label: 'In an operation',
  render: () => (
    <ApiaryProvider connection={{ schema: demoSchema }} defaults={{ query: demoSearch.query }}>
      <FieldSearch />
    </ApiaryProvider>
  ),
});
