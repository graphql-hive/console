import type { ReactNode } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider, type ApiaryData } from '../../../state';
import { LOCAL_ENDPOINT } from '../../../store';
import { demoOperation, demoSchema, demoSearch } from '../../../testing/demo';
import { Workspace } from './workspace';

export const nav: NavPath = 'Bricks/Workspace';

// Two operations in one document, with a value for each one's variables.
const query = `${demoOperation.query}\n${demoSearch.query}`;
const variables = '{\n  "upc": "top-1",\n  "term": "lamp"\n}';

// Runs in-process against the demo schema, so Run works with no server.
const Framed = ({ children, data }: { children: ReactNode; data?: ApiaryData }) => (
  <div style={{ height: 640, width: '100%' }}>
    <ApiaryProvider
      connection={{ endpoint: LOCAL_ENDPOINT, schema: demoSchema }}
      defaults={{ query, variables }}
      data={data}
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
    <Framed data={{ permissions: { readOnly: true } }}>
      <Workspace view="browse" />
    </Framed>
  ),
});
