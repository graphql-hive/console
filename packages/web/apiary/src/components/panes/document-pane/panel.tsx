import type { ReactNode } from 'react';
import { MenuFooter } from '@graphql-hive/honeycomb-primitives';
import { Scoped } from '../../primitives/scoped/scoped';
import type { DocumentPaneLabels } from './document-pane.labels';
import { panelStyles } from './panel.css';

// Each editor brings its own heading, with its switch of views in it. The run key works from
// inside, so a value can be changed and tried without closing the popover.
export const Panel = ({
  onRun,
  runKeys,
  wide = false,
  labels,
  children,
}: {
  onRun: () => void;
  runKeys: readonly string[];
  wide?: boolean;
  labels: DocumentPaneLabels;
  children: ReactNode;
}) => (
  <Scoped
    className={wide ? panelStyles.wide : panelStyles.narrow}
    onKeyDown={event => {
      if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      onRun();
    }}
  >
    {children}
    <MenuFooter
      density="dense"
      hints={[{ keys: ['esc'], label: labels.hintClose }]}
      endHint={{ keys: runKeys, label: labels.hintRun }}
    />
  </Scoped>
);
