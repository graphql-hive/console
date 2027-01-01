import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { demoCollections } from '../../../testing/demo';
import { scope } from '../../../theme/scope';
import { defaultDocumentPaneLabels } from './document-pane.labels';
import { SaveControl } from './save-control';

export const nav: NavPath = 'Panes/Document Pane/Save Control';

// `saved` is a document that is in a collection: the disk saves at once, with a dot while there are
// changes. Without it the folder opens the form that asks for a name and a collection.
export const Playground = createPreview({
  controls: defineControls({
    saved: { type: 'boolean', default: true },
    changed: { type: 'boolean', default: true },
    saving: { type: 'boolean', default: false },
    canCreate: { type: 'boolean', default: true },
  }),
  render: ({ saved, changed, saving, canCreate }) => (
    <div {...scope} style={{ display: 'flex', justifyContent: 'flex-end', paddingBlockStart: 320 }}>
      <SaveControl
        savedIn={saved ? demoCollections[0]?.id : undefined}
        changed={changed}
        saving={saving}
        name="productPage"
        collections={{ list: demoCollections }}
        canCreate={canCreate}
        onSave={() => {}}
        labels={defaultDocumentPaneLabels}
      />
    </div>
  ),
});
