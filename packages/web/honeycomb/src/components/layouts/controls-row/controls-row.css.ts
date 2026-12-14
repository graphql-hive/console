import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const side = style([
  resetStyles.box,
  layered({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: vars.space[2] }),
]);

export const controlsRowStyles = {
  row: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: vars.space[2],
      minHeight: '2.25rem',
    }),
  ]),

  leading: side,
  search: style([resetStyles.box, layered({ width: '20rem', maxWidth: '100%' })]),
  trailing: style([side, layered({ marginInlineStart: 'auto' })]),
};
