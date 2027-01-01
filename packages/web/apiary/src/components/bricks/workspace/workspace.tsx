import { Sheet } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick, useAppValue } from '../../../state';
import { type LabView } from '../../../store';
import { scope } from '../../../theme/scope';
import type { LabDocumentSection, LabNoSchema } from '../../panes/document-pane/document-pane';
import { ResponsePane, type LabResponseTab } from '../../panes/response-pane/response-pane';
import { Resizer } from '../../primitives/resizer/resizer';
import { DocumentGroup } from '../document-group/document-group';
import { EnvVariablesEditor, EnvVariablesNote } from '../env-variables-editor/env-variables-editor';
import { LabPanel, type LabPanelTab } from '../lab-panel/lab-panel';
import { PreflightApproval } from '../preflight-approval/preflight-approval';
import { PreflightEditor } from '../preflight-editor/preflight-editor';
import { PreflightPrompt } from '../preflight-prompt/preflight-prompt';
import { workspaceStyles } from './workspace.css';

export type WorkspaceProps = {
  /**
   * `panel` puts the side panel beside the document. `inline` has no panel: the fields are ticked
   * inside the document. Without it the workspace follows the store's view, which LabBar switches.
   */
  view?: LabView;
  /** The side panel's tabs, all of them when left out. With one, its switch goes. */
  panelTabs?: readonly LabPanelTab[];
  /** The document's Variables, Headers and Extensions chips, all of them when left out. */
  documentSections?: readonly LabDocumentSection[];
  /**
   * The response's views, all of them when left out. Query plan and Preflight are not in the list:
   * they follow the host's `data`.
   */
  responseTabs?: readonly LabResponseTab[];
  /**
   * What the Schema tab, the Builder tab and Inline fields say when there is no schema, in the
   * host's words.
   */
  noSchema?: LabNoSchema;
};

/**
 * The whole editor: the side panel, the open documents and the response, side by side with a
 * handle between each. Env variables and the preflight script open over it, each in a sheet.
 */
export const Workspace = ({
  view: shownView,
  panelTabs,
  documentSections,
  responseTabs,
  noSchema,
}: WorkspaceProps) => {
  const labels = useLabels('labBar');
  const {
    view: storeView,
    queryPlanFullScreen: planFullScreen,
    environmentOpen,
    setEnvironmentOpen,
    preflightOpen,
    setPreflightOpen,
    preflightDraft,
    savePreflight,
    discardPreflight,
  } = useAppPick(
    'view',
    'queryPlanFullScreen',
    'environmentOpen',
    'setEnvironmentOpen',
    'preflightOpen',
    'setPreflightOpen',
    'preflightDraft',
    'savePreflight',
    'discardPreflight',
  );
  const scriptReadOnly = useAppValue('data').preflight?.readOnly !== undefined;
  const sheetLabels = { close: labels.sheetClose, closeKey: labels.sheetCloseKey };
  const view = shownView ?? storeView;
  // Inline fields has no panel. The panel stays mounted and hidden under it, on the same tab.
  const inline = view === 'inline';

  // One tree for every view, so the editor, its history and the response survive a switch. The
  // query plan in full screen takes the place of everything else.
  return (
    <div {...scope} className={workspaceStyles.container}>
      <PreflightPrompt />
      <PreflightApproval />
      <Sheet
        fill
        open={environmentOpen}
        onOpenChange={setEnvironmentOpen}
        title={labels.envVariables}
        description={<EnvVariablesNote />}
        labels={sheetLabels}
      >
        <div {...scope} className={workspaceStyles.sheet}>
          <EnvVariablesEditor />
        </div>
      </Sheet>
      <Sheet
        fill
        open={preflightOpen}
        onOpenChange={setPreflightOpen}
        title={labels.preflightScript}
        labels={sheetLabels}
        // Closing any other way keeps the draft, and the bar's button says it is there.
        actions={
          scriptReadOnly
            ? undefined
            : [
                {
                  label: labels.preflightCancel,
                  variant: 'secondary',
                  onClick: () => {
                    discardPreflight();
                    setPreflightOpen(false);
                  },
                },
                {
                  label: labels.preflightSave,
                  disabled: preflightDraft === undefined,
                  onClick: () => {
                    savePreflight();
                    setPreflightOpen(false);
                  },
                },
              ]
        }
      >
        <div {...scope} className={workspaceStyles.sheet}>
          <PreflightEditor />
        </div>
      </Sheet>
      <Resizer
        orientation="horizontal"
        defaultSizePercent={31}
        minSizePercent={22}
        maxSizePercent={50}
        only={inline || planFullScreen ? 'second' : undefined}
        firstPane={<LabPanel tabs={panelTabs} noSchema={noSchema} />}
        secondPane={
          <Resizer
            orientation="horizontal"
            defaultSizePercent={56}
            only={planFullScreen ? 'second' : undefined}
            firstPane={
              <DocumentGroup
                compose={inline}
                noSchema={inline ? noSchema : undefined}
                sections={documentSections}
              />
            }
            secondPane={<ResponsePane tabs={responseTabs} />}
          />
        }
      />
    </div>
  );
};
