import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { truncate } from '../styles/truncate';
import { resetStyles } from '../styles/reset.css';

const title = { ...typography.bodyDense, ...truncate, color: vars.text.primary } as const;

export const checksListStyles = {
  list: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', minWidth: 0, listStyle: 'none' }),
  ]),

  row: style([
    resetStyles.box,
    layered({
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      paddingBlock: vars.space[2.5],
      boxShadow: `inset 0 1px 0 ${vars.border.subtle}`,
    }),
  ]),

  text: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[0.5],
      minWidth: 0,
    }),
  ]),

  title: style([resetStyles.box, layered({ ...title, maxWidth: '100%' })]),

  // The whole row is the link's click target; the link itself stays where its text is.
  link: style([
    resetStyles.box,
    layered({
      ...title,
      maxWidth: '100%',
      outline: 0,
      textDecorationLine: 'none',
      selectors: {
        '&::after': { content: '', position: 'absolute', inset: 0 },
        '&:hover': { textDecorationLine: 'underline' },
        '&:focus-visible::after': {
          outline: `2px solid ${vars.focus.ring}`,
          outlineOffset: '2px',
          borderRadius: vars.radius.sm,
        },
      },
    }),
  ]),

  meta: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, ...truncate, maxWidth: '100%', color: vars.text.tertiary }),
  ]),

  status: style([resetStyles.box, layered({ display: 'flex', flex: 'none' })]),
};
