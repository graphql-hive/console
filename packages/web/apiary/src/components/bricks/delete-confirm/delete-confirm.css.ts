import { style, vars } from '../../../theme';

export const deleteConfirmStyles = {
  root: style(
    { width: 'min(19rem, var(--available-width))', padding: vars.space[1.5] },
    'delete-confirm',
  ),
};
