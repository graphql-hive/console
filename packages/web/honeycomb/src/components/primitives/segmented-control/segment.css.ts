import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { resetStyles } from '../../../styles/reset.css';

// The track and its segments, shared by SegmentedControl and by Tabs drawn as a track.

// Base UI marks the current one `data-active` on a tab and `data-pressed` on a toggle.
const on = '&[data-active], &[data-pressed]';

export const segmentStyles = {
  track: recipe({
    base: [
      resetStyles.box,
      layered({
        position: 'relative',
        isolation: 'isolate',
        display: 'inline-flex',
        // The thumb sits 3px inside the track, with 2px between segments.
        gap: '2px',
        padding: '3px',
        borderRadius: vars.radius.md,
        background: vars.bg.track,
      }),
    ],
  }),

  segment: recipe({
    base: [
      resetStyles.box,
      layered({
        ...focusRing,
        ...transition('color'),
        position: 'relative',
        zIndex: 1,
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
          '&:hover:not([data-active], [data-pressed], [data-disabled])': {
            color: vars.text.primary,
          },
          [on]: { color: vars.text.primary },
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
  }),

  // One thumb per track, under the labels. It is placed over the selected segment with the
  // `--active-tab-*` variables (Base UI's Tabs sets them; SegmentedControl measures its own), so it
  // slides when the selection changes.
  thumb: style([
    resetStyles.box,
    layered({
      ...transition('transform', 'width'),
      position: 'absolute',
      top: 0,
      left: 0,
      width: 'var(--active-tab-width)',
      height: 'var(--active-tab-height)',
      transform: 'translate(var(--active-tab-left), var(--active-tab-top))',
      borderRadius: vars.radius.sm,
      background: vars.bg.trackThumb,
      boxShadow: vars.shadow.lift,
      pointerEvents: 'none',
    }),
  ]),
};
