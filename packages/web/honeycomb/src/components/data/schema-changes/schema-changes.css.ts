import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const schemaChangesStyles = {
  list: resetStyles.box,

  item: style([resetStyles.box, layered({ borderBottom: `1px solid ${vars.border.subtle}` })]),

  row: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      paddingBlock: vars.space[3],
      color: vars.text.tertiary,
    }),
  ]),

  toggle: style([
    resetStyles.box,
    layered({
      ...focusRing,
      width: '100%',
      textAlign: 'start',
      cursor: 'pointer',
    }),
  ]),

  detail: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[5],
      padding: `${vars.space[1]} 0 ${vars.space[6]} ${vars.space[6]}`,
    }),
  ]),

  why: style([
    resetStyles.box,
    layered({ ...typography.voiceBodyDense, color: vars.text.secondary }),
  ]),

  operations: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[2],
      flex: '1 1 420px',
    }),
  ]),

  side: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[5],
      flex: '0 1 280px',
    }),
  ]),

  coordinate: style([
    resetStyles.box,
    layered({
      ...typography.code,
      color: vars.text.primary,
      overflowWrap: 'anywhere',
    }),
  ]),

  change: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, flex: 1, color: vars.text.secondary }),
  ]),
};
