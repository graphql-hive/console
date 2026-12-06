import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

export const pageToolbarStyles = {
  toolbar: style([
    resetStyles.box,
    layered({
      display: 'inline-flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[0.5],
      padding: vars.space[0.5],
      borderRadius: vars.radius.md,
      background: vars.bg.surface,
      boxShadow: vars.shadow.lift,
    }),
  ]),

  separator: style([
    resetStyles.box,
    layered({
      flex: 'none',
      width: '1px',
      height: '1rem',
      marginInline: vars.space[1],
      background: vars.border.subtle,
    }),
  ]),
};
