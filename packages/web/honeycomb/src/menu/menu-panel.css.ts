import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import * as reset from '../styles/reset.css';

export const panelHead = style([
  reset.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2],
    paddingBlock: `${vars.space[3.5]} ${vars.space[2.5]}`,
    paddingInline: `${vars.space[4]} ${vars.space[3]}`,
    color: vars.text.primary,
  }),
]);

export const panelTitle = style([reset.box, layered(typography.heading)]);

export const spacer = style([reset.box, layered({ flex: 1 })]);

export const footer = style([
  reset.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[4],
    paddingBlock: vars.space[2.5],
    paddingInline: vars.space[4],
    borderTop: `1px solid ${vars.border.subtle}`,
  }),
]);

export const hint = style([
  reset.box,
  layered({
    ...typography.help,
    display: 'inline-flex',
    alignItems: 'center',
    gap: vars.space[1],
    color: vars.text.tertiary,
    whiteSpace: 'nowrap',
  }),
]);

export const empty = style([
  reset.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: vars.space[2],
    paddingBlock: `${vars.space[2]} ${vars.space[6]}`,
    paddingInline: vars.space[2],
    selectors: {
      '&[data-dimmed]': { opacity: 0.6 },
    },
  }),
]);

export const emptyTile = style([
  reset.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '2rem',
    height: '2rem',
    borderRadius: vars.radius.md,
    background: vars.bg.track,
    color: vars.text.secondary,
  }),
]);

export const emptyTitle = style([
  reset.box,
  layered({ ...typography.bodyStrong, color: vars.text.primary }),
]);

export const emptyBody = style([
  reset.box,
  layered({ ...typography.bodyDense, color: vars.text.secondary }),
]);

export const skeleton = style([
  reset.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    paddingBlock: vars.space[1.5],
    paddingInline: vars.space[2.5],
  }),
]);

export const skeletonLead = style([
  reset.box,
  layered({
    flex: 'none',
    width: '1rem',
    height: '1rem',
    borderRadius: vars.radius.full,
    background: vars.bg.track,
  }),
]);

export const skeletonText = style([
  reset.box,
  layered({ display: 'flex', flexDirection: 'column' }),
]);

const line = (height: string) =>
  style([reset.box, layered({ display: 'flex', alignItems: 'center', height })]);

export const skeletonTitle = line('1.25rem');

export const skeletonSubtitle = line('1rem');

const bar = style([
  reset.box,
  layered({ borderRadius: vars.radius.xs, background: vars.bg.track }),
]);

// Bar lengths vary down a list so it doesn't read as a table.
export const titleBar = styleVariants(
  { short: '9rem', medium: '10.75rem', long: '12.5rem' },
  width => [bar, layered({ width, height: '0.625rem' })],
);

export const subtitleBar = styleVariants(
  { short: '6.625rem', medium: '7.375rem', long: '8.125rem' },
  width => [bar, layered({ width, height: '0.5rem' })],
);
