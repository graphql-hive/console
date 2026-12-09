import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

/** The When column's width, which the open event's details step past. */
export const whenWidth = 100;

export const auditLogBlockStyles = {
  // Lined up under the Event column: past When and the gap between the two.
  details: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      columnGap: vars.space[12],
      rowGap: vars.space[1],
      paddingInlineStart: `calc(${whenWidth / 16}rem + ${vars.space[4]})`,
    }),
  ]),

  facts: style([resetStyles.box, layered({ flex: '1 1 20rem', minWidth: 0, maxWidth: '30.5rem' })]),
};
