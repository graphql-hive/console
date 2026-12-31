import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider } from '../../../state';
import { createApiaryStore } from '../../../store';
import { ExtensionsEditor } from './extensions-editor';

export const nav: NavPath = 'Bricks/Extensions Editor';

const seeded = (extensions: string) => {
  const store = createApiaryStore();
  store.setState({ extensions });
  return store;
};

export const PersistedQuery = createPreview({
  label: 'Persisted query',
  render: () => (
    <div style={{ width: 622 }}>
      <ApiaryProvider
        store={seeded(
          '{\n  "persistedQuery": {\n    "version": 1,\n    "sha256Hash": "ecf4edb46db40b5132295c0291d62fb65d6759a9eedfa4d5d612dd5ec54a6b38"\n  }\n}',
        )}
      >
        <ExtensionsEditor />
      </ApiaryProvider>
    </div>
  ),
});

export const NotValid = createPreview({
  label: 'Not valid',
  render: () => (
    <div style={{ width: 622 }}>
      <ApiaryProvider store={seeded('{ persistedQuery: ')}>
        <ExtensionsEditor />
      </ApiaryProvider>
    </div>
  ),
});
