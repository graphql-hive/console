import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { listStyles } from '@graphql-hive/honeycomb-primitives/styles/list.css';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { popupOpen } from '@graphql-hive/honeycomb-primitives/styles/popup-open';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const column = [
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', minWidth: 0 }),
];

const row = style([listStyles.menuRow]);

// A row for something that no longer works is drawn in the disabled color, part by part.
const disabled = layered({
  selectors: {
    [`${row}[data-disabled] &`]: { color: vars.text.disabled },
  },
});

const lead = [resetStyles.box, layered({ display: 'flex', flex: 'none' })];

export const actionListStyles = {
  root: style(column),

  item: style(column),

  row,

  lead: styleVariants({
    default: [...lead, layered({ color: vars.text.secondary }), disabled],
    danger: [...lead, layered({ color: vars.status.danger }), disabled],
    warning: [...lead, layered({ color: vars.status.warning }), disabled],
  }),

  title: styleVariants({
    default: [resetStyles.box, disabled],
    danger: [resetStyles.box, layered({ color: vars.status.danger })],
  }),

  quiet: style([resetStyles.box, disabled]),

  caret: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', color: vars.text.secondary }),
  ]),

  // Takes no room until the row is hovered, holds the focus or has its menu open.
  menu: style([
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
        [`${row}:is(:hover, :focus-within) &, &:has(${popupOpen})`]: {
          width: '1.5rem',
          marginInlineStart: 0,
          overflow: 'visible',
          opacity: 1,
        },
      },
    }),
  ]),

  footnote: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      paddingBlockStart: vars.space[2],
      color: vars.text.tertiary,
    }),
  ]),
};
