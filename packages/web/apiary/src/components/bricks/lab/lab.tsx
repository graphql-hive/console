import { scope } from '../../../theme/scope';
import { EditorActionsContext } from '../editor/editor-actions-context';
import { editorActions as allEditorActions, type EditorAction } from '../editor/format';
import { LabBar, type LabBarProps } from '../lab-bar/lab-bar';
import { Workspace, type WorkspaceProps } from '../workspace/workspace';
import { labStyles as styles } from './lab.css';

export type LabProps = WorkspaceProps &
  LabBarProps & {
    /**
     * The buttons Lab's editors show in their corner, both when left out. Each editor shows only
     * those that fit it: Env variables has nothing to prettify.
     */
    editorActions?: readonly EditorAction[];
  };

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
  editorActions = allEditorActions,
  ...workspace
}: LabProps) => (
  <EditorActionsContext.Provider value={editorActions}>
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
  </EditorActionsContext.Provider>
);
