import type { ReactNode } from 'react';
import { MenuFooter } from '@graphql-hive/honeycomb-primitives';
import { scope } from '../../../theme/scope';
import type { DocumentPaneLabels } from './document-pane.labels';
import { panelStyles } from './panel.css';

// A popover is drawn outside the pane, so what it holds needs the scope again.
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
  <div
    {...scope}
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
  </div>
);
