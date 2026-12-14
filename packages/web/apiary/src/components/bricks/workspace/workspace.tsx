import { useAppStore } from '../../../state';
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
   * `browse` and `classic` put the schema in a panel beside the document. `compose` has no panel:
   * the fields are ticked inside the document. Without it the workspace follows the store's view,
   * which LabBar switches.
   */
  view?: LabView;
} & Pick<DocumentGroupProps, 'noSchema'>;

/**
 * The whole editor: the schema and operations panel, the open documents and the response, side by
 * side with a handle between each.
 */
export const Workspace = ({ view: shownView, noSchema }: WorkspaceProps) => {
  const { view: storeView, queryPlanFullScreen: planFullScreen } = useAppStore.pick(
    'view',
    'queryPlanFullScreen',
  );
  const view = shownView ?? storeView;
  const response = <ResponsePane />;

  // The query plan in full screen takes the place of everything else.
  if (planFullScreen) {
    return (
      <div {...scope} className={workspaceStyles.container}>
        {response}
      </div>
    );
  }

  if (view === 'compose') {
    return (
      <div {...scope} className={workspaceStyles.container}>
        <PreflightPrompt />
        <Resizer
          orientation="horizontal"
          defaultSizePercent={50}
          firstPane={<DocumentGroup compose noSchema={noSchema} />}
          secondPane={response}
        />
      </div>
    );
  }

  return (
    <div {...scope} className={workspaceStyles.container}>
      <PreflightPrompt />
      <Resizer
        orientation="horizontal"
        defaultSizePercent={31}
        minSizePercent={15}
        maxSizePercent={50}
        firstPane={<LabPanel view={view} />}
        secondPane={
          <Resizer
            orientation="horizontal"
            defaultSizePercent={56}
            firstPane={<DocumentGroup />}
            secondPane={response}
          />
        }
      />
    </div>
  );
};
