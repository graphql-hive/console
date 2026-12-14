import type { ReactNode } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { graphiqlTestSchema } from '../../../shared';
import { ApiaryProvider } from '../../../state';
import { LOCAL_ENDPOINT } from '../../../store';
import { Lab } from './lab';

export const nav: NavPath = 'Bricks/Lab';

const query = `query ExampleQuery {
  isTest
  test {
    id
  }
}
`;

const Framed = ({ endpoint, children }: { endpoint: string; children: ReactNode }) => (
  <div style={{ width: 1280, height: 720 }}>
    <ApiaryProvider endpoint={endpoint} schema={graphiqlTestSchema} defaultQuery={query}>
      {children}
    </ApiaryProvider>
  </div>
);

// The bar switches views, opens Env variables as a tab, and switches between Live and Mock.
export const Default = createPreview(() => (
  <Framed endpoint={LOCAL_ENDPOINT}>
    <Lab mode={{}} />
  </Framed>
));

// A host with no endpoint: Live is disabled and every run is answered with made-up data.
export const NoEndpoint = createPreview({
  label: 'No endpoint, mock only',
  render: () => (
    <Framed endpoint="">
      <Lab defaultView="compose" mode={{ liveDisabled: true }} />
    </Framed>
  ),
});
