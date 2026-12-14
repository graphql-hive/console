import { useState } from 'react';
import { scope } from '../../../theme/scope';
import { LabBar, type LabBarProps, type LabView } from '../lab-bar/lab-bar';
import { Workspace, type WorkspaceProps } from '../workspace/workspace';
import { labStyles as styles } from './lab.css';

export type LabProps = Omit<WorkspaceProps, 'view'> &
  Pick<LabBarProps, 'mode' | 'end'> & {
    /** The view shown first. The bar switches between them. */
    defaultView?: LabView;
  };

/** The whole Lab: the bar over the workspace, with the view the bar picks. */
export const Lab = ({ defaultView = 'browse', mode, end, ...workspace }: LabProps) => {
  const [view, setView] = useState<LabView>(defaultView);

  return (
    <div {...scope} className={styles.container}>
      <LabBar
        view={view}
        onViewChange={setView}
        mode={mode}
        preflight={workspace.preflight !== undefined}
        end={end}
      />
      <div className={styles.workspace}>
        <Workspace view={view} {...workspace} />
      </div>
    </div>
  );
};
