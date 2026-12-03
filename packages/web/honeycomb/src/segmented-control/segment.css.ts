import { typography, vars } from '@graphql-hive/design-tokens';
import { recipe } from '@vanilla-extract/recipes';
import { focusRing } from '../styles/focus';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import * as reset from '../styles/reset.css';

// The track and its segments, shared by SegmentedControl and by Tabs drawn as a track.

export const track = recipe({
  base: [
    reset.box,
    layered({
      display: 'inline-flex',
      // The thumb sits 3px inside the track, with 2px between segments.
      gap: '2px',
      padding: '3px',
      borderRadius: vars.radius.md,
      background: vars.bg.track,
    }),
  ],
});

// Base UI marks the current one `data-active` on a tab and `data-pressed` on a toggle.
const on = '&[data-active], &[data-pressed]';

export const segment = recipe({
  base: [
    reset.box,
    layered({
      ...focusRing,
      ...transition('background-color', 'color', 'box-shadow'),
      display: 'inline-flex',
      flex: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      gap: vars.space[1.5],
      borderRadius: vars.radius.sm,
      color: vars.text.secondary,
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      userSelect: 'none',
      selectors: {
        ...focusRing.selectors,
        [on]: {
          background: vars.bg.trackThumb,
          boxShadow: vars.shadow.lift,
          color: vars.text.primary,
        },
        '&[data-disabled]': { color: vars.text.disabled, cursor: 'not-allowed' },
      },
    }),
  ],
  variants: {
    size: {
      md: layered({ ...typography.control, height: '1.875rem', paddingInline: vars.space[3.5] }),
      sm: layered({
        ...typography.controlSmall,
        height: '1.625rem',
        paddingInline: vars.space[2.5],
      }),
    },
    iconOnly: {
      true: layered({ aspectRatio: '1', paddingInline: 0 }),
      false: {},
    },
  },
});
