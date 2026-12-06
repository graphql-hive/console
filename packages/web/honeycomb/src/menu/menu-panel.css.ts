import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';
import { skeletonStyles } from '../styles/skeleton.css';

const panelHead = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2],
    paddingBlock: `${vars.space[3.5]} ${vars.space[2.5]}`,
    paddingInline: `${vars.space[4]} ${vars.space[3]}`,
    color: vars.text.primary,
  }),
]);

const panelTitle = style([resetStyles.box, layered(typography.heading)]);

const spacer = style([resetStyles.box, layered({ flex: 1 })]);

const footer = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[4],
    paddingBlock: vars.space[2.5],
    paddingInline: vars.space[4],
    borderTop: `1px solid ${vars.border.subtle}`,
  }),
]);

const hint = style([
  resetStyles.box,
  layered({
    ...typography.help,
    display: 'inline-flex',
    alignItems: 'center',
    gap: vars.space[1],
    color: vars.text.tertiary,
    whiteSpace: 'nowrap',
  }),
]);

const empty = style([
  resetStyles.box,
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

const emptyTile = style([
  resetStyles.box,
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

const emptyTitle = style([
  resetStyles.box,
  layered({ ...typography.bodyStrong, color: vars.text.primary }),
]);

const emptyBody = style([
  resetStyles.box,
  layered({ ...typography.bodyDense, color: vars.text.secondary }),
]);

const skeleton = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    paddingBlock: vars.space[1.5],
    paddingInline: vars.space[2.5],
  }),
]);

const skeletonLead = style([
  resetStyles.box,
  layered({
    flex: 'none',
    width: '1rem',
    height: '1rem',
    borderRadius: vars.radius.full,
    background: vars.bg.track,
  }),
]);

const skeletonText = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column' }),
]);

const line = (height: string) =>
  style([resetStyles.box, layered({ display: 'flex', alignItems: 'center', height })]);

const skeletonTitle = line('1.25rem');

const skeletonSubtitle = line('1rem');

// Bar lengths vary down a list so it doesn't read as a table.
const titleBar = styleVariants({ short: '9rem', medium: '10.75rem', long: '12.5rem' }, width => [
  skeletonStyles.bar,
  layered({ width, height: '0.625rem' }),
]);

const subtitleBar = styleVariants(
  { short: '6.625rem', medium: '7.375rem', long: '8.125rem' },
  width => [skeletonStyles.bar, layered({ width, height: '0.5rem' })],
);

export const menuPanelStyles = {
  panelHead,
  panelTitle,
  spacer,
  footer,
  hint,
  empty,
  emptyTile,
  emptyTitle,
  emptyBody,
  skeleton,
  skeletonLead,
  skeletonText,
  skeletonTitle,
  skeletonSubtitle,
  titleBar,
  subtitleBar,
};
