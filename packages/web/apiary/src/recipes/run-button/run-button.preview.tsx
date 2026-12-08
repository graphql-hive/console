import { createPreview, type NavPath } from 'react-foundry';
import { graphiqlTestSchema } from '../../shared';
import { ApiaryProvider } from '../../state';
import { LOCAL_ENDPOINT } from '../../store';
import { RunButton } from './run-button';

export const nav: NavPath = 'Recipes/Run Button';

const Host = ({ children }: React.PropsWithChildren) => (
  <ApiaryProvider endpoint={LOCAL_ENDPOINT} schema={graphiqlTestSchema} theme={false}>
    {children}
  </ApiaryProvider>
);

export const Standalone = createPreview({
  label: 'Standalone',
  render: () => (
    <Host>
      <RunButton operation="{ isTest }" />
    </Host>
  ),
});

export const Labeled = createPreview({
  label: 'Custom text',
  render: () => (
    <Host>
      <RunButton operation="{ test { id } }" text="Try this query" />
    </Host>
  ),
});

export const Several = createPreview({
  label: 'Several on one page',
  render: () => (
    <Host>
      <div style={{ display: 'flex', gap: 12 }}>
        <RunButton operation="{ isTest }" text="Run A" />
        <RunButton operation="{ test { id } }" text="Run B" />
        <RunButton operation="{ nope }" text="Run invalid" />
      </div>
    </Host>
  ),
});
