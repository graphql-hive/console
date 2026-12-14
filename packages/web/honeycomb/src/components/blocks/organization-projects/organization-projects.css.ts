import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const organizationProjectsStyles = {
  // The trend, then the count in a column of its own width so the counts line up down the table.
  requests: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'end',
      gap: vars.space[4],
      height: '1.5rem',
    }),
  ]),
  requestsCount: style([
    resetStyles.box,
    layered({ ...typography.code, width: '4rem', color: vars.text.primary, textAlign: 'end' }),
  ]),

  // As tall as a card with a project in it, so the grid doesn't jump when they arrive.
  cardLoading: style([resetStyles.box, layered({ height: '9rem' })]),
};
