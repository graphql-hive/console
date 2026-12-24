import type { ReactNode } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider, type ApiaryData } from '../../../state';
import { LOCAL_ENDPOINT, type LabPanelTab } from '../../../store';
import { demoOperation, demoSchema, demoSearch } from '../../../testing/demo';
import { Workspace } from './workspace';

export const nav: NavPath = 'Bricks/Workspace';

// Two operations in one document, with a value for each one's variables.
const query = `${demoOperation.query}\n${demoSearch.query}`;
const variables = '{\n  "upc": "top-1",\n  "term": "lamp"\n}';

// Runs in-process against the demo schema, so Run works with no server.
const Framed = ({
  children,
  data,
  panelTab,
}: {
  children: ReactNode;
  data?: ApiaryData;
  panelTab?: LabPanelTab;
}) => (
  <div style={{ height: 640, width: '100%' }}>
    <ApiaryProvider
      connection={{ endpoint: LOCAL_ENDPOINT, schema: demoSchema }}
      defaults={{ query, variables, panelTab }}
      data={data}
    >
      {children}
    </ApiaryProvider>
  </div>
);

export const SidePanel = createPreview({
  label: 'Side panel',
  render: () => (
    <Framed>
      <Workspace view="panel" />
    </Framed>
  ),
});

export const BuilderTab = createPreview({
  label: 'Builder tab',
  render: () => (
    <Framed panelTab="builder">
      <Workspace view="panel" />
    </Framed>
  ),
});

export const InlineFields = createPreview({
  label: 'Inline fields',
  render: () => (
    <Framed>
      <Workspace view="inline" />
    </Framed>
  ),
});

export const ViewOnly = createPreview({
  label: 'View only',
  render: () => (
    <Framed data={{ permissions: { readOnly: true } }}>
      <Workspace view="panel" />
    </Framed>
  ),
});
