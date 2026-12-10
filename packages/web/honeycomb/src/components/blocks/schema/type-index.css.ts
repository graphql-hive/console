import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column', minWidth: 0 } as const;

const code = (color: string) =>
  style([resetStyles.box, layered({ ...typography.codeSmall, flex: 'none', color })]);

export const typeIndexStyles = {
  root: style([resetStyles.box, layered({ ...column, gap: vars.space[2], minHeight: '100%' })]),

  summary: style([resetStyles.box, layered({ ...typography.overline, color: vars.text.tertiary })]),

  head: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: vars.space[2],
      minHeight: vars.space[8],
    }),
  ]),

  countAndSort: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[2], minWidth: 0 }),
  ]),

  count: style([
    resetStyles.box,
    layered({ ...typography.overline, flex: 'none', color: vars.text.tertiary }),
  ]),

  sort: style([
    resetStyles.box,
    layered({
      ...typography.label,
      ...transition('color'),
      display: 'flex',
      alignItems: 'center',
      borderRadius: vars.radius.xs,
      color: vars.text.secondary,
      cursor: 'pointer',
      selectors: {
        '&:hover, &[data-popup-open]': { color: vars.text.primary },
        '&:focus-visible': focusRing,
      },
    }),
  ]),

  list: style([resetStyles.box, layered({ ...column, listStyle: 'none' })]),

  row: style([
    resetStyles.box,
    layered({
      ...column,
      ...transition('background-color'),
      gap: vars.space[1.5],
      paddingBlock: vars.space[4],
      paddingInline: vars.space[2],
      borderRadius: vars.radius.sm,
      textDecoration: 'none',
      selectors: {
        '&:hover': { background: vars.bg.hover },
        '&[aria-current]': { background: vars.bg.selected },
        '&:focus-visible': focusRing,
      },
    }),
  ]),

  top: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[2], minWidth: 0 }),
  ]),

  name: style([
    resetStyles.box,
    layered({ ...typography.body, ...truncate, color: vars.text.primary }),
  ]),

  kind: code(vars.text.tertiary),
  value: code(vars.text.secondary),

  spacer: style([resetStyles.box, layered({ flex: 1 })]),

  bar: style(layered({ width: '100%' })),

  groupHead: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[1.5],
      width: '100%',
      paddingBlock: vars.space[1.5],
      paddingInline: vars.space[2.5],
      borderRadius: vars.radius.sm,
      cursor: 'pointer',
      selectors: {
        '&:focus-visible': focusRing,
      },
    }),
  ]),

  caret: style([resetStyles.box, layered({ display: 'flex', color: vars.text.tertiary })]),

  groupLabel: style([
    resetStyles.box,
    layered({
      ...typography.overline,
      ...transition('color'),
      color: vars.text.tertiary,
      selectors: {
        [`button:hover > &`]: { color: vars.text.secondary },
      },
    }),
  ]),

  /** The collapsed groups, kept in view under the list as it scrolls. */
  pinned: style([
    resetStyles.box,
    layered({
      ...column,
      position: 'sticky',
      insetBlockEnd: 0,
      marginBlockStart: 'auto',
      paddingBlockStart: vars.space[2],
      borderBlockStart: `1px solid ${vars.border.subtle}`,
      background: vars.bg.canvas,
    }),
  ]),

  skeletonRow: style([
    resetStyles.box,
    layered({
      ...column,
      gap: vars.space[1.5],
      paddingBlock: vars.space[4],
      paddingInline: vars.space[2],
    }),
  ]),

  skeletonName: style(layered({ height: vars.space[3], marginBlock: vars.space[1] })),
  skeletonBar: style(layered({ width: '100%', height: vars.space[1] })),
};
