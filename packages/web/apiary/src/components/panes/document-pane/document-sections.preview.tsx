import { useState } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider } from '../../../state';
import { LOCAL_ENDPOINT } from '../../../store';
import { demoOperation, demoSchema } from '../../../testing/demo';
import { scope } from '../../../theme/scope';
import { defaultDocumentPaneLabels } from './document-pane.labels';
import { DocumentSections } from './document-sections';

export const nav: NavPath = 'Panes/Document Pane/Sections';

// The chips as they sit at the foot of the editor, which draws the box around them. Each opens
// upward, so the preview leaves room above.
const Chips = () => {
  const [open, setOpen] = useState(false);
  return (
    <div {...scope} style={{ display: 'flex', paddingBlockStart: 360 }}>
      <DocumentSections
        sections={['variables', 'headers', 'extensions']}
        counts={{ variables: 2, headers: 1, extensions: 0 }}
        variables={{ open, onOpenChange: setOpen, wide: false }}
        onRun={() => {}}
        runKeys={['⌘', '↵']}
        labels={defaultDocumentPaneLabels}
      />
    </div>
  );
};

export const Example = createPreview(() => (
  <ApiaryProvider
    connection={{ endpoint: LOCAL_ENDPOINT, schema: demoSchema }}
    defaults={{ query: demoOperation.query, variables: demoOperation.variables }}
  >
    <Chips />
  </ApiaryProvider>
));
