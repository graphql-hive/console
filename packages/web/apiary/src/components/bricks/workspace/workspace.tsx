import { useAppStore } from '../../../state';
import { scope } from '../../../theme/scope';
import { ResponsePane, type ResponsePaneProps } from '../../panes/response-pane/response-pane';
import { Resizer } from '../../primitives/resizer/resizer';
import { DocumentGroup, type DocumentGroupProps } from '../document-group/document-group';
import { LabPanel, type LabPanelProps } from '../lab-panel/lab-panel';
import { PreflightPrompt } from '../preflight-prompt/preflight-prompt';
import { workspaceStyles } from './workspace.css';

export type WorkspaceProps = {
  /**
   * `browse` and `classic` put the schema in a panel beside the document. `compose` has no panel:
   * the fields are ticked inside the document.
   */
  view?: LabPanelProps['view'] | 'compose';
  /** Browse and Classic: fields cannot be added to the document. */
  readOnly?: boolean;
} & Pick<
  DocumentGroupProps,
  'fieldUsage' | 'noSchema' | 'save' | 'note' | 'preflight' | 'operations'
> &
  ResponsePaneProps;

/**
 * The whole editor: the schema and operations panel, the open documents and the response, side by
 * side with a handle between each. Use EditorGroup for the last two without the panel.
 */
export const Workspace = ({
  view,
  readOnly,
  fieldUsage,
  noSchema,
  save,
  note,
  preflight,
  operations,
  queryPlan,
}: WorkspaceProps) => {
  const planFullScreen = useAppStore.use.queryPlanFullScreen();
  const response = <ResponsePane queryPlan={queryPlan} />;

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
          defaultSizePercent={64}
          firstPane={
            <DocumentGroup
              compose
              fieldUsage={fieldUsage}
              noSchema={noSchema}
              save={save}
              note={note}
              preflight={preflight}
              operations={operations}
            />
          }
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
        firstPane={<LabPanel view={view} readOnly={readOnly} operations={operations} />}
        secondPane={
          <Resizer
            orientation="horizontal"
            defaultSizePercent={56}
            firstPane={<DocumentGroup save={save} note={note} preflight={preflight} />}
            secondPane={response}
          />
        }
      />
    </div>
  );
};
