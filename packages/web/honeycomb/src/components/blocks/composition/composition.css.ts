import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = (gap: string) =>
  style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column', gap })]);

const text = style([resetStyles.box, layered({ ...typography.body, color: vars.text.secondary })]);

export const compositionStyles = {
  text,

  method: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[4],
    }),
  ]),

  form: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[3],
      width: '18.5rem',
      maxWidth: '100%',
    }),
  ]),

  actions: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: vars.space[3] }),
  ]),

  banner: style([resetStyles.box, layered({ alignSelf: 'stretch' })]),

  versionRow: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: vars.space[3],
      minHeight: '1.75rem',
    }),
  ]),

  versionLabel: style([resetStyles.box, layered({ ...typography.body, color: vars.text.primary })]),

  versionValue: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[3] }),
  ]),

  build: style([resetStyles.box, layered({ ...typography.codeSmall, color: vars.text.tertiary })]),

  targets: column(vars.space[3]),

  filters: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: vars.space[3] }),
  ]),

  search: style([resetStyles.box, layered({ width: '15rem', maxWidth: '100%' })]),

  setting: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: vars.space[1.5],
    }),
  ]),

  errors: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[3],
      // The table's detail row has the rest of the padding.
      paddingInlineStart: vars.space[3],
    }),
  ]),

  errorsList: style([resetStyles.box, layered({ alignSelf: 'stretch' })]),

  local: column(vars.space[3]),
};
