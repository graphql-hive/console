import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { popupOpen } from '../../../styles/popup-open';
import { truncate } from '../../../styles/truncate';
import { dotStyles } from '../../../styles/dot.css';
import { resetStyles } from '../../../styles/reset.css';

/** Matches a chip's button while what it opens is open. */
export const filterChipOpen = popupOpen;

export const filterChipOpenRing = `inset 0 0 0 1.5px ${vars.accent.selectedEdge}`;

/** The raised box a chip is drawn on, shared with the Filter button that starts a FilterRow. */
export const filterChipSurface = {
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
    // Not :last-child: an open popover puts focus guards around its trigger.
    '&:has(~ button)': { borderStartEndRadius: 0, borderEndEndRadius: 0 },
  },
} as const;

/**
 * No fill of its own, for chips that share one box. The whole chip is the button: its name has no
 * surface to stand on, so a hover that stopped at the separator would read as half a control.
 */
const flat = style(
  layered({
    background: 'transparent',
    boxShadow: 'none',
    selectors: {
      '&:has(button:hover)': { background: vars.fill.neutral },
    },
  }),
);

export const filterChipStyles = {
  chip: style([
    resetStyles.box,
    layered({
      ...filterChipSurface,
      position: 'relative',
      selectors: {
        // The edge is drawn over the segments, so a hovered segment's fill doesn't cover it.
        [`&:has(:is(${filterChipOpen}))::after`]: {
          content: '',
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          boxShadow: filterChipOpenRing,
          pointerEvents: 'none',
        },
      },
    }),
  ]),

  /** Sunk into the surface it sits on, for a chip in a row of controls that is not a filter row. */
  inset: style(layered({ background: vars.bg.inset, boxShadow: 'none' })),

  flat,

  dot: style([dotStyles.dot, layered({ background: vars.accent.line })]),

  key: style([
    resetStyles.box,
    layered({
      ...segment,
      flex: 'none',
      color: vars.text.secondary,
      selectors: {
        // The value's button reaches under the name, so a press on the name lands on it.
        [`${flat} &`]: { pointerEvents: 'none' },
      },
    }),
  ]),

  value: style([resetStyles.box, layered(segment)]),

  valueButton: style([
    resetStyles.box,
    layered({
      ...segment,
      ...pressable,
      selectors: {
        ...pressable.selectors,
        [`${flat} &:hover`]: { background: 'none' },
        [`${flat} &::before`]: { content: '', position: 'absolute', inset: 0 },
      },
    }),
  ]),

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
      ...transition('opacity'),
      selectors: {
        // A hovered segment's fill ends where the separator is, so the line would read as its edge.
        '&:has(+ button:hover)': { opacity: 0 },
        'button:hover + &': { opacity: 0 },
        // The same while it is open, when a focus guard may sit between the two.
        [`&:has(+ :is(${filterChipOpen}))`]: { opacity: 0 },
        [`&:has(+ * + :is(${filterChipOpen}))`]: { opacity: 0 },
        [`:is(${filterChipOpen}) + &`]: { opacity: 0 },
        [`:is(${filterChipOpen}) + * + &`]: { opacity: 0 },
      },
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
      selectors: {
        ...pressable.selectors,
        // Over the value's button, which fills a flat chip.
        [`${flat} &`]: { position: 'relative' },
      },
    }),
  ]),
};
