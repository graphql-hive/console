import type { ReactNode } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { graphiqlTestSchema } from '../../../shared';
import { ApiaryProvider } from '../../../state';
import { LOCAL_ENDPOINT } from '../../../store';
import { Workspace } from './workspace';

export const nav: NavPath = 'Bricks/Workspace';

const query = `query ExampleQuery {
  isTest
  test {
    id
  }
}

query SecondQuery {
  isTest
}
`;

// Runs in-process against the bundled schema, so Run works with no server.
const Framed = ({
  children,
  documentsStorageKey,
}: {
  children: ReactNode;
  documentsStorageKey?: string;
}) => (
  <div style={{ height: 640, width: '100%' }}>
    <ApiaryProvider
      endpoint={LOCAL_ENDPOINT}
      schema={graphiqlTestSchema}
      defaultQuery={query}
      documentsStorageKey={documentsStorageKey}
    >
      {children}
    </ApiaryProvider>
  </div>
);

export const Classic = createPreview(() => (
  <Framed>
    <Workspace view="classic" />
  </Framed>
));

export const Browse = createPreview(() => (
  <Framed>
    <Workspace view="browse" />
  </Framed>
));

export const Compose = createPreview(() => (
  <Framed>
    <Workspace view="compose" />
  </Framed>
));

export const ViewOnly = createPreview({
  label: 'View only',
  render: () => (
    <Framed>
      <Workspace view="browse" readOnly />
    </Framed>
  ),
});

export const KeptAcrossReloads = createPreview({
  label: 'Kept across reloads',
  render: () => (
    <Framed documentsStorageKey="apiary-foundry-workspace-documents">
      <Workspace view="classic" />
    </Framed>
  ),
});
