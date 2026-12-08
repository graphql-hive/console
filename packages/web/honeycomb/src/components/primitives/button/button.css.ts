import { typography, vars } from '@graphql-hive/design-tokens';
import { createVar, fallbackVar, style, type StyleRule } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { edge } from '../../../styles/edge';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { resetStyles } from '../../../styles/reset.css';

const hover = '&:hover:not([data-disabled])';
// A button stays pressed while the menu or panel it opened is showing.
const pressed = '&:active:not([data-disabled]), &[aria-expanded="true"], &[data-popup-open]';

type Fill = { rest: string; hover: string; pressed: string; edge?: string; text: string };

// What the button is filled with right now, so the dot's ring can match it.
const surface = createVar();

const fill = ({ rest, edge: edgeColor, text, ...states }: Fill): StyleRule =>
  layered({
    vars: { [surface]: rest },
    background: surface,
    color: text,
    boxShadow: edgeColor ? edge(edgeColor) : 'none',
    selectors: {
      [hover]: { vars: { [surface]: states.hover } },
      [pressed]: { vars: { [surface]: states.pressed } },
    },
  });

const split = style([resetStyles.box, layered({ display: 'inline-flex', flex: 'none' })]);

const fills = {
  primary: {
    rest: vars.fill.primary,
    hover: vars.fill.primaryHover,
    pressed: vars.fill.primaryPressed,
    edge: vars.fill.primaryEdge,
    text: vars.on.primary,
  },
  soft: {
    rest: vars.fill.accentSoft,
    hover: vars.fill.accentSoftHover,
    pressed: vars.fill.accentSoftPressed,
    edge: vars.accent.softEdge,
    text: vars.on.accentSoft,
  },
  secondary: {
    rest: vars.bg.surface,
    hover: vars.bg.hover,
    pressed: vars.bg.pressed,
    edge: vars.border.default,
    text: vars.text.primary,
  },
  danger: {
    rest: vars.bg.surface,
    hover: vars.bg.hover,
    pressed: vars.bg.pressed,
    edge: vars.border.default,
    text: vars.status.danger,
  },
} satisfies Record<string, Fill>;

// The segment takes the same hover and pressed fills as the label half.
const segmentFill = ({ rest, edge: edgeColor, text, ...states }: Required<Fill>): StyleRule =>
  layered({
    background: rest,
    color: text,
    boxShadow: edge(edgeColor),
    selectors: {
      [hover]: { background: states.hover },
      [pressed]: { background: states.pressed },
    },
  });

export const buttonStyles = {
  split,

  button: recipe({
    base: [
      resetStyles.box,
      layered({
        ...focusRing,
        ...transition('background-color', 'color', 'box-shadow'),
        display: 'inline-flex',
        flex: 'none',
        alignItems: 'center',
        justifyContent: 'center',
        gap: vars.space[1.5],
        borderRadius: vars.radius.md,
        whiteSpace: 'nowrap',
        cursor: 'pointer',
        userSelect: 'none',
        selectors: {
          ...focusRing.selectors,
          '&[data-disabled]': { opacity: 0.5, cursor: 'not-allowed' },
          [`${split} > &:focus-visible`]: { zIndex: 1 },
          // The split segment follows, so the label gives up its trailing corners and padding.
          [`${split} > &:first-child`]: {
            paddingInlineEnd: `calc(${vars.space[1.5]} + ${vars.space[1]} + 1px)`,
            borderStartEndRadius: 0,
            borderEndEndRadius: 0,
          },
        },
      }),
    ],
    variants: {
      variant: {
        primary: fill(fills.primary),
        soft: fill(fills.soft),
        secondary: fill(fills.secondary),
        danger: fill(fills.danger),
        ghost: layered({
          background: 'none',
          color: vars.text.secondary,
          selectors: {
            [hover]: {
              vars: { [surface]: vars.fill.neutral },
              background: surface,
              color: vars.text.primary,
            },
            [pressed]: {
              vars: { [surface]: vars.fill.neutralPressed },
              background: surface,
              color: vars.text.primary,
            },
            // A ghost toggle that is on, such as the pin of a pinned page.
            '&[aria-pressed="true"], &[aria-pressed="true"]:is([aria-expanded="true"], [data-popup-open])':
              {
                vars: { [surface]: vars.fill.accentSoft },
                background: surface,
                color: vars.on.accentSoft,
              },
            '&[aria-pressed="true"]:hover:not([data-disabled])': {
              vars: { [surface]: vars.fill.accentSoftHover },
              background: surface,
              color: vars.on.accentSoft,
            },
            '&[aria-pressed="true"]:active:not([data-disabled])': {
              vars: { [surface]: vars.fill.accentSoftPressed },
              background: surface,
              color: vars.on.accentSoft,
            },
          },
        }),
      },
      size: {
        md: layered({ ...typography.control, height: '2.125rem', paddingInline: vars.space[3.5] }),
        sm: layered({
          ...typography.controlSmall,
          height: '1.75rem',
          paddingInline: vars.space[2.5],
        }),
        xs: layered({ height: '1.5rem', borderRadius: vars.radius.sm }),
      },
      iconOnly: {
        true: layered({ aspectRatio: '1', paddingInline: 0 }),
        false: {},
      },
    },
  }),

  /** The second click target of a split button: a rule and a 12px icon. */
  segment: recipe({
    base: [
      resetStyles.box,
      layered({
        ...focusRing,
        ...transition('background-color', 'color'),
        position: 'relative',
        display: 'inline-flex',
        flex: 'none',
        alignItems: 'center',
        // Sits over the label's trailing edge, so the two edges draw one rule.
        marginInlineStart: '-1px',
        borderStartEndRadius: vars.radius.md,
        borderEndEndRadius: vars.radius.md,
        cursor: 'pointer',
        selectors: {
          ...focusRing.selectors,
          '&:focus-visible': { ...focusRing.selectors?.['&:focus-visible'], zIndex: 1 },
          '&[data-disabled]': { opacity: 0.5, cursor: 'not-allowed' },
        },
      }),
    ],
    variants: {
      variant: {
        primary: segmentFill(fills.primary),
        soft: segmentFill(fills.soft),
        secondary: segmentFill(fills.secondary),
        danger: segmentFill(fills.danger),
        ghost: layered({
          color: vars.text.secondary,
          boxShadow: `inset 1px 0 0 0 ${vars.border.default}`,
          selectors: {
            [hover]: { background: vars.fill.neutral, color: vars.text.primary },
            [pressed]: { background: vars.fill.neutralPressed, color: vars.text.primary },
          },
        }),
      },
      size: {
        md: layered({ height: '2.125rem' }),
        sm: layered({ height: '1.75rem' }),
      },
    },
    // The segment is close to square: the room around the icon grows with the button's height.
    compoundVariants: [
      ...(['primary', 'soft', 'secondary', 'danger'] as const).flatMap(variant => [
        {
          variants: { variant, size: 'md' as const },
          style: layered({ paddingInline: `calc(1px + ${vars.space[2.5]})` }),
        },
        {
          variants: { variant, size: 'sm' as const },
          style: layered({ paddingInline: `calc(1px + ${vars.space[2]})` }),
        },
      ]),
      // A ghost segment has no edge at its end.
      {
        variants: { variant: 'ghost', size: 'md' },
        style: layered({ paddingInline: `calc(1px + ${vars.space[2.5]}) ${vars.space[2.5]}` }),
      },
      {
        variants: { variant: 'ghost', size: 'sm' },
        style: layered({ paddingInline: `calc(1px + ${vars.space[2]}) ${vars.space[2]}` }),
      },
    ],
  }),

  iconWrap: style([resetStyles.box, layered({ position: 'relative', display: 'flex' })]),

  /** Unseen activity: a 7px dot on the icon's top corner, ringed so it reads on any icon. */
  dot: style([
    resetStyles.box,
    layered({
      position: 'absolute',
      insetBlockStart: '-2px',
      insetInlineEnd: '-1px',
      width: '0.4375rem',
      height: '0.4375rem',
      borderRadius: vars.radius.full,
      background: vars.accent.line,
      boxShadow: `0 0 0 1.5px ${fallbackVar(surface, vars.bg.canvas)}`,
    }),
  ]),
};
