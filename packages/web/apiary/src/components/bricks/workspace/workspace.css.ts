import { style } from '../../../theme';

export const workspaceStyles = {
  container: style(
    { display: 'flex', flex: '1 1 0', flexDirection: 'column', minWidth: 0, height: '100%' },
    'workspace',
  ),

  // What a sheet holds takes the sheet's height, so the editor in it fills what is left.
  sheet: style({ flex: '1 1 0', minHeight: 0 }, 'workspace-sheet'),
};
