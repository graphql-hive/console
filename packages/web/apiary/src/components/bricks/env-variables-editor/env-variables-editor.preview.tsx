import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider } from '../../../state';
import { createApiaryStore } from '../../../store';
import { EnvVariablesEditor } from './env-variables-editor';

export const nav: NavPath = 'Bricks/Env Variables Editor';

const seeded = (environment: string) => {
  const store = createApiaryStore({ persist: false });
  store.setState({ environment });
  return store;
};

export const WithValues = createPreview({
  label: 'With values',
  render: () => (
    <div style={{ width: 506, height: 320 }}>
      <ApiaryProvider store={seeded('token=abc123\nregion=eu-west-1\n')}>
        <EnvVariablesEditor />
      </ApiaryProvider>
    </div>
  ),
});

export const Empty = createPreview(() => (
  <div style={{ width: 506, height: 320 }}>
    <ApiaryProvider store={seeded('')}>
      <EnvVariablesEditor />
    </ApiaryProvider>
  </div>
));
