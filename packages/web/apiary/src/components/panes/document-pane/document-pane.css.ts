import { style } from '../../../theme';

export const documentPaneStyles = {
  container: style({ display: 'flex', flexDirection: 'column', height: '100%' }, 'document-pane'),
  editor: style({ flex: 1, minHeight: 0 }, 'document-pane-editor'),
};
