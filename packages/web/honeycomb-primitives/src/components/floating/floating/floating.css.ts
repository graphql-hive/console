import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { edge } from '../../../styles/edge';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { resetStyles } from '../../../styles/reset.css';

export const floatingStyles = {
  /** A tip with a title: the title over a sentence or two, 260px wide as Figma draws it. */
  tipTitle: style([
    resetStyles.box,
    layered({ ...typography.label, display: 'block', marginBlockEnd: vars.space[0.5] }),
  ]),
  tipBody: style([
    resetStyles.box,
    layered({ ...typography.voiceBodyDense, display: 'block', width: '15rem' }),
  ]),

  positioner: style([resetStyles.box, layered({ outline: 0 })]),

  /** The dim behind a dialog or the CommandMenu: bg/scrim with a 4px blur, as Figma's Scrim. */
  scrim: style([
    resetStyles.box,
    layered({
      ...transition('opacity'),
      position: 'fixed',
      inset: 0,
      background: vars.bg.scrim,
      backdropFilter: 'blur(4px)',
      selectors: {
        '&[data-starting-style], &[data-ending-style]': { opacity: 0 },
      },
    }),
  ]),

  /** The surface of anything that floats: fill, edge, radius, padding and the popover shadow. */
  floating: recipe({
    base: [
      resetStyles.box,
      layered({
        boxShadow: vars.shadow.popover,
        transformOrigin: 'var(--transform-origin)',
        outline: 0,
        selectors: {
          '&[data-starting-style], &[data-ending-style]': { opacity: 0, transform: 'scale(0.97)' },
        },
        ...transition('opacity', 'transform'),
      }),
    ],
    variants: {
      kind: {
        tip: layered({
          ...typography.help,
          maxWidth: 'min(20rem, var(--available-width))',
          overflowWrap: 'anywhere',
          paddingBlock: vars.space[2],
          paddingInline: vars.space[2.5],
          borderRadius: vars.radius.md,
          background: vars.fill.inverse,
          color: vars.on.inverse,
        }),
        // A tip that names a shortcut: one line, tighter at the end to fit the keycaps.
        shortcut: layered({
          ...typography.label,
          display: 'flex',
          alignItems: 'center',
          gap: vars.space[2],
          minHeight: '2rem',
          paddingBlock: vars.space[1.5],
          paddingInline: `${vars.space[2.5]} ${vars.space[1.5]}`,
          borderRadius: vars.radius.md,
          background: vars.fill.inverse,
          color: vars.on.inverse,
          whiteSpace: 'nowrap',
        }),
        menu: layered({
          maxWidth: 'var(--available-width)',
          maxHeight: 'var(--available-height)',
          overflowY: 'auto',
          padding: vars.space[2],
          borderRadius: vars.radius.lg,
          background: vars.bg.raised,
          color: vars.text.primary,
          boxShadow: `${edge(vars.border.default)}, ${vars.shadow.popover}`,
        }),
        panel: layered({
          maxWidth: 'var(--available-width)',
          borderRadius: vars.radius.lg,
          background: vars.bg.raised,
          color: vars.text.primary,
          overflow: 'hidden',
        }),
        dialog: layered({
          borderRadius: vars.radius.lg,
          background: vars.bg.raised,
          color: vars.text.primary,
        }),
        sheet: layered({
          borderRadius: vars.radius.xl,
          background: vars.bg.raised,
          color: vars.text.primary,
        }),
      },
    },
  }),
};
