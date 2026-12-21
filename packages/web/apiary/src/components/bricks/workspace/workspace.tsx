import { useAppPick } from '../../../state';
import { type LabView } from '../../../store';
import { scope } from '../../../theme/scope';
import { ResponsePane } from '../../panes/response-pane/response-pane';
import { Resizer } from '../../primitives/resizer/resizer';
import { DocumentGroup, type DocumentGroupProps } from '../document-group/document-group';
import { LabPanel } from '../lab-panel/lab-panel';
import { PreflightPrompt } from '../preflight-prompt/preflight-prompt';
import { workspaceStyles } from './workspace.css';

export type WorkspaceProps = {
  /**
   * `panel` puts the side panel beside the document. `inline` has no panel: the fields are ticked
   * inside the document. Without it the workspace follows the store's view, which LabBar switches.
   */
  view?: LabView;
} & Pick<DocumentGroupProps, 'noSchema'>;

/**
 * The whole editor: the side panel, the open documents and the response, side by side with a
 * handle between each.
 */
export const Workspace = ({ view: shownView, noSchema }: WorkspaceProps) => {
  const { view: storeView, queryPlanFullScreen: planFullScreen } = useAppPick(
    'view',
    'queryPlanFullScreen',
  );
  const view = shownView ?? storeView;
  // Inline fields has no panel. The panel stays mounted and hidden under it, on the same tab.
  const inline = view === 'inline';

  // One tree for every view, so the editor, its history and the response survive a switch. The
  // query plan in full screen takes the place of everything else.
  return (
    <div {...scope} className={workspaceStyles.container}>
      <PreflightPrompt />
      <Resizer
        orientation="horizontal"
        defaultSizePercent={31}
        minSizePercent={22}
        maxSizePercent={50}
        only={inline || planFullScreen ? 'second' : undefined}
        firstPane={<LabPanel />}
        secondPane={
          <Resizer
            orientation="horizontal"
            defaultSizePercent={56}
            only={planFullScreen ? 'second' : undefined}
            firstPane={<DocumentGroup compose={inline} noSchema={inline ? noSchema : undefined} />}
            secondPane={<ResponsePane />}
          />
        }
      />
    </div>
  );
};
