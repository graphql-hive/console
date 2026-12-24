import { style, vars } from '../../../theme';

const bar = {
  display: 'block',
  height: '0.5rem',
  borderRadius: vars.radius.xs,
  backgroundColor: vars.bg.track,
} as const;

export const skeletonStyles = {
  lines: style({
    flex: 1,
    overflow: 'hidden',
    paddingBlockStart: vars.space[1],
  }),

  row: style({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    height: '26px',
    paddingInline: vars.space[4],
  }),

  number: style({ ...bar, width: '1rem', flexShrink: 0 }),

  code: style({ ...bar, flexShrink: 1 }),

  annotation: style({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    marginInlineStart: 'auto',
    flexShrink: 0,
  }),

  track: style({ ...bar, height: '0.25rem', width: '90px' }),

  value: style({ ...bar, width: '2rem' }),
};
