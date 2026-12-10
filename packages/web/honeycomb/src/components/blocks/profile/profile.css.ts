import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { listStyles } from '@graphql-hive/honeycomb-primitives/styles/list.css';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const tokenRow = style([listStyles.menuRow]);

// A token that no longer works is drawn in the disabled color, part by part.
const stopped = layered({
  selectors: {
    [`${tokenRow}[data-disabled] &`]: { color: vars.text.disabled },
  },
});

const lead = [resetStyles.box, layered({ display: 'flex', flex: 'none' }), stopped];

export const profileStyles = {
  content: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3], minWidth: 0 }),
  ]),

  text: style([resetStyles.box, layered({ ...typography.body, color: vars.text.secondary })]),

  form: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[3],
    }),
  ]),

  field: style([resetStyles.box, layered({ width: '20rem', maxWidth: '100%' })]),

  rows: style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column' })]),

  // SettingRow's line, with a button where the switch is.
  actionRow: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[6],
      paddingBlockStart: vars.space[3],
      paddingBlockEnd: `calc(${vars.space[3]} + 1px)`,
      boxShadow: `inset 0 -1px 0 ${vars.border.subtle}`,
    }),
  ]),

  rowText: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }),
  ]),

  rowTitle: style([
    resetStyles.box,
    layered({ ...typography.bodyStrong, color: vars.text.primary }),
  ]),

  rowDescription: style([
    resetStyles.box,
    layered({ ...typography.voiceBodyDense, color: vars.text.secondary }),
  ]),

  rowAction: style([resetStyles.box, layered({ display: 'flex', flex: 'none' })]),

  tokens: style([
    listStyles.list,
    layered({
      gap: vars.space[0.5],
      paddingBlockStart: vars.space[1],
      paddingBlockEnd: vars.space[3],
    }),
  ]),

  tokenRow,

  lead: styleVariants({
    default: [...lead, layered({ color: vars.text.secondary })],
    danger: [...lead, layered({ color: vars.status.danger })],
  }),

  tokenTitle: styleVariants({
    default: [resetStyles.box, stopped],
    danger: [resetStyles.box, layered({ color: vars.status.danger })],
  }),

  tokenQuiet: style([resetStyles.box, stopped]),

  // Takes no room until the row is hovered, holds the focus or has its menu open.
  tokenMenu: style([
    resetStyles.box,
    layered({
      ...transition('opacity', 'width', 'margin-inline-start'),
      display: 'flex',
      flex: 'none',
      justifyContent: 'flex-end',
      width: 0,
      marginInlineStart: `calc(-1 * ${vars.space[3]})`,
      overflow: 'hidden',
      opacity: 0,
      selectors: {
        [`${tokenRow}:is(:hover, :focus-within) &, &:has([data-popup-open])`]: {
          width: '1.5rem',
          marginInlineStart: 0,
          overflow: 'visible',
          opacity: 1,
        },
      },
    }),
  ]),
};
