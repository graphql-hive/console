import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

export const feedbackPanelStyles = {
  panel: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      width: '25rem',
      maxHeight: 'var(--available-height)',
    }),
  ]),

  body: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[1],
      minHeight: 0,
      paddingBlock: `${vars.space[2]} ${vars.space[4]}`,
      paddingInline: vars.space[4],
    }),
  ]),

  form: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'stretch',
      gap: vars.space[3],
    }),
  ]),

  prompt: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.secondary }),
  ]),

  kind: style([resetStyles.box, layered({ display: 'flex' })]),

  context: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      display: 'flex',
      alignItems: 'center',
      alignSelf: 'start',
      gap: vars.space[2],
      color: vars.text.secondary,
      cursor: 'pointer',
    }),
  ]),

  actions: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[3] }),
  ]),

  reply: style([
    resetStyles.box,
    layered({
      ...typography.help,
      flex: 1,
      minWidth: 0,
      ...truncate,
      color: vars.text.tertiary,
    }),
  ]),

  publicIssue: style([
    resetStyles.box,
    layered({
      ...typography.help,
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      paddingTop: vars.space[3],
      boxShadow: `inset 0 1px 0 ${vars.border.subtle}`,
      color: vars.text.tertiary,
    }),
  ]),
};
