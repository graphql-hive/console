import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';
import { skeletonStyles } from '../../../styles/skeleton.css';

const line = (height: string) =>
  style([resetStyles.box, layered({ display: 'flex', alignItems: 'center', height })]);

export const menuPanelStyles = {
  panelHead: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      paddingBlock: `${vars.space[3.5]} ${vars.space[2.5]}`,
      paddingInline: `${vars.space[4]} ${vars.space[3]}`,
      color: vars.text.primary,
    }),
  ]),

  panelTitle: style([resetStyles.box, layered(typography.heading)]),
  spacer: style([resetStyles.box, layered({ flex: 1 })]),

  footer: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[4],
      paddingBlock: vars.space[2.5],
      paddingInline: vars.space[4],
      borderTop: `1px solid ${vars.border.subtle}`,
    }),
  ]),

  hint: style([
    resetStyles.box,
    layered({
      ...typography.help,
      display: 'inline-flex',
      alignItems: 'center',
      gap: vars.space[1],
      color: vars.text.tertiary,
      whiteSpace: 'nowrap',
    }),
  ]),

  empty: style([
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
  ]),

  emptyTile: style([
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
  ]),

  emptyTitle: style([
    resetStyles.box,
    layered({ ...typography.bodyStrong, color: vars.text.primary }),
  ]),

  emptyBody: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.secondary }),
  ]),

  skeleton: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      paddingBlock: vars.space[1.5],
      paddingInline: vars.space[2.5],
    }),
  ]),

  skeletonLead: style([
    resetStyles.box,
    layered({
      flex: 'none',
      width: '1rem',
      height: '1rem',
      borderRadius: vars.radius.full,
      background: vars.bg.track,
    }),
  ]),

  skeletonText: style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column' })]),

  skeletonTitle: line('1.25rem'),
  skeletonSubtitle: line('1rem'),

  // Bar lengths vary down a list so it doesn't read as a table.
  titleBar: styleVariants({ short: '9rem', medium: '10.75rem', long: '12.5rem' }, width => [
    skeletonStyles.bar,
    layered({ width, height: '0.625rem' }),
  ]),

  subtitleBar: styleVariants({ short: '6.625rem', medium: '7.375rem', long: '8.125rem' }, width => [
    skeletonStyles.bar,
    layered({ width, height: '0.5rem' }),
  ]),
};
