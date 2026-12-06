import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

export const activityPanelStyles = {
  panel: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      width: '25rem',
      maxHeight: 'var(--available-height)',
    }),
  ]),

  filter: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      paddingInline: vars.space[4],
      paddingBlockEnd: vars.space[3],
    }),
  ]),

  rule: style([
    resetStyles.box,
    layered({
      flex: 'none',
      height: '1px',
      marginBlock: vars.space[1],
      background: vars.border.subtle,
    }),
  ]),

  body: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      flexDirection: 'column',
      gap: vars.space[1],
      minHeight: 0,
      maxHeight: '32.625rem',
      padding: vars.space[2],
      overflowY: 'auto',
    }),
  ]),

  loading: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5] }),
  ]),

  group: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5] }),
  ]),

  entry: style([resetStyles.box, layered({ textDecoration: 'none' })]),
};
