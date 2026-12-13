import { scope } from '../../../theme/scope';
import { ResponsePane } from '../../panes/response-pane/response-pane';
import { Resizer } from '../../primitives/resizer/resizer';
import { DocumentGroup } from '../document-group/document-group';
import { LabPanel, type LabPanelProps } from '../lab-panel/lab-panel';
import { workspaceStyles } from './workspace.css';

export type WorkspaceProps = LabPanelProps;

/**
 * The whole editor: the schema and operations panel, the open documents and the response, side by
 * side with a handle between each. Use EditorGroup for the last two without the panel.
 */
export const Workspace = ({ view, readOnly }: WorkspaceProps) => (
  <div {...scope} className={workspaceStyles.container}>
    <Resizer
      orientation="horizontal"
      defaultSizePercent={31}
      minSizePercent={15}
      maxSizePercent={50}
      firstPane={<LabPanel view={view} readOnly={readOnly} />}
      secondPane={
        <Resizer
          orientation="horizontal"
          defaultSizePercent={56}
          firstPane={<DocumentGroup />}
          secondPane={<ResponsePane />}
        />
      }
    />
  </div>
);
