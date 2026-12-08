import { typography, vars } from '@graphql-hive/design-tokens';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

const open = '[aria-expanded="true"], [data-popup-open]';
const openRing = `inset 0 0 0 1.5px ${vars.accent.selectedEdge}`;
const openEdge = `${openRing}, ${vars.shadow.lift}`;

const surface = {
  ...typography.label,
  display: 'inline-flex',
  alignItems: 'center',
  minWidth: 0,
  maxWidth: '100%',
  height: '1.75rem',
  borderRadius: vars.radius.md,
  background: vars.bg.surface,
  boxShadow: vars.shadow.lift,
  color: vars.text.primary,
  whiteSpace: 'nowrap',
} as const;

const segment = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[1],
  minWidth: 0,
  height: '100%',
  paddingInline: vars.space[2],
} as const;

// A segment that can be pressed. The ring sits inside, so the chip's own corners don't clip it.
const pressable = {
  ...focusRing,
  ...transition('background-color'),
  outlineOffset: '-2px',
  borderRadius: 'inherit',
  cursor: 'pointer',
  selectors: {
    ...focusRing.selectors,
    '&:hover': { background: vars.fill.neutral },
    '&:not(:first-child)': { borderStartStartRadius: 0, borderEndStartRadius: 0 },
    '&:not(:last-child)': { borderStartEndRadius: 0, borderEndEndRadius: 0 },
  },
} as const;

export const filterRowStyles = {
  row: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: vars.space[2],
      minWidth: 0,
    }),
  ]),

  /** The Filter button: raised like the chips it produces, and never pressed in. */
  button: style([
    resetStyles.box,
    layered({
      ...surface,
      ...focusRing,
      ...transition('box-shadow'),
      flex: 'none',
      gap: vars.space[1.5],
      paddingInline: vars.space[2.5],
      cursor: 'pointer',
      userSelect: 'none',
      selectors: {
        ...focusRing.selectors,
        '&:hover': { boxShadow: `${edge(vars.border.strong)}, ${vars.shadow.lift}` },
        [`&:is(${open})`]: { boxShadow: openEdge },
      },
    }),
  ]),

  chip: style([
    resetStyles.box,
    layered({
      ...surface,
      position: 'relative',
      selectors: {
        // The edge is drawn over the segments, so a hovered segment's fill doesn't cover it.
        [`&:has(:is(${open}))::after`]: {
          content: '',
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          boxShadow: openRing,
          pointerEvents: 'none',
        },
      },
    }),
  ]),

  key: style([resetStyles.box, layered({ ...segment, flex: 'none', color: vars.text.secondary })]),

  value: style([resetStyles.box, layered(segment)]),

  valueButton: style([resetStyles.box, layered({ ...segment, ...pressable })]),

  text: style([resetStyles.box, layered(truncate)]),

  caret: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', color: vars.text.tertiary }),
  ]),

  separator: style([
    resetStyles.box,
    layered({
      flex: 'none',
      width: '1px',
      height: vars.space[3.5],
      background: vars.border.default,
    }),
  ]),

  clear: style([
    resetStyles.box,
    layered({
      ...segment,
      ...pressable,
      flex: 'none',
      paddingInline: vars.space[1.5],
      color: vars.text.secondary,
    }),
  ]),
};
