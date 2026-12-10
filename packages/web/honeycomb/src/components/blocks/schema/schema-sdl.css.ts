import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const schemaSdlStyles = {
  root: style([
    resetStyles.box,
    layered({
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr) 23.75rem',
      alignItems: 'start',
      gap: vars.space[10],
    }),
  ]),

  viewer: style([resetStyles.box, layered({ minWidth: 0, height: '43.5rem' })]),

  empty: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '22.5rem',
    }),
  ]),
};
