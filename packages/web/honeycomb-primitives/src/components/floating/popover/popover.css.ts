import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';

export const popoverStyles = {
  form: style(
    layered({
      display: 'flex',
      flexDirection: 'column',
      width: '25rem',
      maxHeight: 'var(--available-height)',
    }),
  ),

  // Figma's Floating at kind = dialog, anchored: 420 wide with 20 of padding, scrolling in a short window.
  dialog: style(
    layered({
      width: 'min(26.25rem, var(--available-width))',
      maxHeight: 'var(--available-height)',
      padding: vars.space[5],
      overflowY: 'auto',
    }),
  ),
};
