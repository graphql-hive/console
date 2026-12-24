import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider } from '../../../state';
import { LOCAL_ENDPOINT } from '../../../store';
import { demoOperation, demoSchema } from '../../../testing/demo';
import { DocumentGroup } from './document-group';

export const nav: NavPath = 'Bricks/Document Group';

// Add tabs with the plus, type a different operation name in each, and close them all to see the
// empty state.
export const Example = createPreview(() => (
  <div style={{ width: 508, height: 520 }}>
    <ApiaryProvider
      connection={{ endpoint: LOCAL_ENDPOINT, schema: demoSchema }}
      defaults={{ query: demoOperation.query, variables: demoOperation.variables }}
    >
      <DocumentGroup />
    </ApiaryProvider>
  </div>
));
