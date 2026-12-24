import { scope } from '../../../theme/scope';
import { LabBar, type LabBarProps } from '../lab-bar/lab-bar';
import { Workspace, type WorkspaceProps } from '../workspace/workspace';
import { labStyles as styles } from './lab.css';

export type LabProps = Omit<WorkspaceProps, 'view'> & LabBarProps;

/**
 * The whole Lab: the bar over the workspace. The view starts at the provider's `defaults.view` and
 * the bar switches it.
 */
export const Lab = ({ mode, end, ...workspace }: LabProps) => (
  <div {...scope} className={styles.container}>
    <LabBar mode={mode} end={end} />
    <div className={styles.workspace}>
      <Workspace {...workspace} />
    </div>
  </div>
);
