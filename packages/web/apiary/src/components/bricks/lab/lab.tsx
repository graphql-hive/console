import { scope } from '../../../theme/scope';
import { LabBar, type LabBarProps } from '../lab-bar/lab-bar';
import { Workspace, type WorkspaceProps } from '../workspace/workspace';
import { labStyles as styles } from './lab.css';

export type LabProps = WorkspaceProps & LabBarProps;

/**
 * The whole Lab: the bar over the workspace. The view starts at the provider's `defaults.view` and
 * the bar switches it, unless `view` locks it.
 */
export const Lab = ({
  mode,
  themes,
  settings,
  subscriptionProtocols,
  end,
  labels,
  ...workspace
}: LabProps) => (
  <div {...scope} className={styles.container}>
    <LabBar
      view={workspace.view}
      mode={mode}
      themes={themes}
      settings={settings}
      subscriptionProtocols={subscriptionProtocols}
      end={end}
      labels={labels}
    />
    <div className={styles.workspace}>
      <Workspace {...workspace} />
    </div>
  </div>
);
