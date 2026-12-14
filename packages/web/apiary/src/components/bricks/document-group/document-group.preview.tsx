import { createPreview, type NavPath } from 'react-foundry';
import { graphiqlTestSchema } from '../../../shared';
import { ApiaryProvider } from '../../../state';
import { LOCAL_ENDPOINT } from '../../../store';
import { DocumentGroup } from './document-group';

export const nav: NavPath = 'Bricks/Document Group';

const query = `query ExampleQuery {
  isTest
  test {
    id
  }
}
`;

// Add tabs with the plus, type a different operation name in each, and close them all to see the
// empty state.
export const Example = createPreview(() => (
  <div style={{ width: 508, height: 520 }}>
    <ApiaryProvider
      connection={{ endpoint: LOCAL_ENDPOINT, schema: graphiqlTestSchema }}
      defaults={{ query }}
    >
      <DocumentGroup />
    </ApiaryProvider>
  </div>
));
