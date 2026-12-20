import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider } from '../../../state';
import { createApiaryStore } from '../../../store';
import { DemoGrid } from '../../utility-components/previews/components';
import { HeadersEditor } from './headers-editor';

export const nav: NavPath = 'Bricks/Headers Editor';

// Normally rendered inside the document pane's Headers popover. Standalone here to
// exercise both modes: key/value rows (add/remove) and the raw JSON toggle.
export const Example = createPreview(() => (
  <DemoGrid>
    <div style={{ width: 380 }}>
      <HeadersEditor />
    </div>
  </DemoGrid>
));

const pair = (name: string, value: string, enabled = true) => ({ name, value, enabled });

// The document's x-debug is sent, so the one for all documents and the provided one are struck.
const replacing = () => {
  const store = createApiaryStore();
  store.setState({
    headers: [pair('x-feature-flag', 'new-checkout'), pair('x-debug', 'verbose')],
    customHeaders: [pair('Authorization', 'Bearer {{token}}'), pair('x-debug', 'true')],
    providedHeaders: { 'x-client-name': 'lab', 'x-debug': 'false', 'x-client-version': '1.4.0' },
    providedHeadersOff: ['x-client-version'],
  });
  return store;
};

export const ThreeGroups = createPreview({
  label: 'Three groups',
  render: () => (
    <DemoGrid>
      <div style={{ width: 440 }}>
        <ApiaryProvider store={replacing()}>
          <HeadersEditor />
        </ApiaryProvider>
      </div>
    </DemoGrid>
  ),
});
