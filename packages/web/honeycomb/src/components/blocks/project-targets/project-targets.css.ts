import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const projectTargetsStyles = {
  // The trend, then the count in a column of its own width so the counts line up down the table.
  requests: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'end',
      gap: vars.space[3],
      height: '1.5rem',
    }),
  ]),
  requestsCount: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, width: '4rem', color: vars.text.primary, textAlign: 'end' }),
  ]),

  // As tall as a Federation target's card, so a project of any type keeps the grid's height.
  cardContent: style([resetStyles.box, layered({ minHeight: '10.75rem' })]),
  cardVersion: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[2], minWidth: 0 }),
  ]),
  cardHash: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, flex: 'none', color: vars.text.secondary }),
  ]),
  cardStatus: style([resetStyles.box, layered({ display: 'flex', marginBlockStart: 'auto' })]),
  cardLoading: style([resetStyles.box, layered({ height: '10.75rem' })]),
};
