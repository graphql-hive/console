import { useRef, useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '../button/button';
import { Facts } from '../facts/facts';
import { sidePanelLabels } from '../fixtures/labels';
import { operationDetails, operationDetailsEdge } from '../fixtures/side-panel';
import { SidePanel } from './side-panel';
import { sidePanelPreviewStyles as styles } from './side-panel.preview.css';

export const nav: NavPath = 'Surfaces/SidePanel';

const noop = () => undefined;
const first = operationDetails[0]!;

export const Playground = createPreview({
  controls: defineControls({
    title: { type: 'text', default: 'Operation details' },
  }),
  render: values => (
    <div className={styles.page}>
      <SidePanel title={values.title} labels={sidePanelLabels} onClose={noop}>
        <Facts items={first.facts} />
      </SidePanel>
    </div>
  ),
});

function Beside(): ReactElement {
  const [open, setOpen] = useState<string>();
  const rows = useRef(new Map<string, HTMLElement>());
  const shown = operationDetails.find(operation => operation.name === open);
  return (
    <div className={styles.beside}>
      <div className={styles.list}>
        {operationDetails.map(operation => (
          <Button
            key={operation.name}
            ref={element => {
              if (element) {
                rows.current.set(operation.name, element);
              }
            }}
            variant={operation.name === open ? 'secondary' : 'ghost'}
            onClick={() => setOpen(operation.name === open ? undefined : operation.name)}
          >
            {operation.name}
          </Button>
        ))}
      </div>
      {shown ? (
        <SidePanel
          title={shown.name}
          labels={sidePanelLabels}
          onClose={() => {
            rows.current.get(shown.name)?.focus();
            setOpen(undefined);
          }}
        >
          <Facts items={shown.facts} />
        </SidePanel>
      ) : null}
    </div>
  );
}

/** The host shows the panel while a row is selected, and puts focus back on the row when it closes. */
export const BesideAList = createPreview(() => (
  <div className={styles.page}>
    <Beside />
  </div>
));

/** A long title wraps, and content taller than the host allows scrolls under the title. */
export const EdgeContent = createPreview(() => (
  <div className={styles.page}>
    <div className={styles.short}>
      <SidePanel title={operationDetailsEdge.name} labels={sidePanelLabels} onClose={noop}>
        <Facts items={operationDetailsEdge.facts} />
      </SidePanel>
    </div>
  </div>
));
