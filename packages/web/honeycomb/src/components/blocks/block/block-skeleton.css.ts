import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { skeletonPulse } from '@graphql-hive/honeycomb-primitives/styles/skeleton.css';
import { style, styleVariants } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column' } as const;

const bar = style([
  resetStyles.box,
  layered({
    display: 'block',
    flex: 'none',
    maxWidth: '100%',
    borderRadius: vars.radius.full,
    background: vars.border.subtle,
    ...skeletonPulse,
  }),
]);

const sized = <Key extends string>(sizes: Record<Key, readonly [string, string]>) =>
  styleVariants(sizes, ([width, height]) => [bar, layered({ width, height })]);

export const blockSkeletonStyles = {
  // Lengths are Figma's, so the bars keep the rhythm of the text they stand in for.
  bar: sized({
    title1: ['8.75rem', '0.625rem'],
    title2: ['6.875rem', '0.625rem'],
    title3: ['10rem', '0.625rem'],
    line1: ['5.625rem', '0.5rem'],
    line2: ['7.5rem', '0.5rem'],
    line3: ['4.375rem', '0.5rem'],
    meta: ['2.5rem', '0.5rem'],
    tick: ['1.75rem', '0.375rem'],
    label: ['4.375rem', '0.625rem'],
    value: ['6.875rem', '1.75rem'],
    note: ['5.625rem', '0.5rem'],
    track: ['100%', '0.25rem'],
    item1: ['7.5rem', '0.625rem'],
    item2: ['10rem', '0.625rem'],
    item3: ['6.25rem', '0.625rem'],
    item4: ['5rem', '0.625rem'],
    icon: ['1rem', '1rem'],
  }),

  rows: style([resetStyles.box, layered(column)]),
  row: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[3], height: '3rem' }),
  ]),
  text: style([
    resetStyles.box,
    layered({ ...column, flex: 1, minWidth: 0, gap: vars.space[1.5] }),
  ]),

  chart: style([resetStyles.box, layered(column)]),
  plot: style([resetStyles.box, layered({ position: 'relative', height: '13.75rem' })]),
  gridline: styleVariants(
    { 0: '0.5rem', 1: '3.5rem', 2: '6.5rem', 3: '9.5rem', 4: '12.5rem' },
    top => [
      resetStyles.box,
      layered({
        position: 'absolute',
        insetInline: 0,
        top,
        height: '1px',
        background: vars.border.subtle,
      }),
    ],
  ),
  area: style([
    resetStyles.box,
    layered({
      position: 'absolute',
      insetInline: 0,
      top: '7rem',
      height: '5.625rem',
      borderRadius: vars.radius.xs,
      background: vars.border.subtle,
      ...skeletonPulse,
    }),
  ]),
  axis: style([
    resetStyles.box,
    layered({ display: 'flex', justifyContent: 'space-between', paddingBlockStart: vars.space[2] }),
  ]),

  stat: style([resetStyles.box, layered({ ...column, gap: vars.space[2.5] })]),
  stats: style([resetStyles.box, layered({ display: 'flex', gap: vars.space[6], minWidth: 0 })]),
  statCell: style([resetStyles.box, layered({ flex: 1, minWidth: 0 })]),

  list: style([resetStyles.box, layered({ ...column, gap: vars.space[3.5] })]),
  item: style([resetStyles.box, layered({ ...column, gap: vars.space[1.5] })]),
};
