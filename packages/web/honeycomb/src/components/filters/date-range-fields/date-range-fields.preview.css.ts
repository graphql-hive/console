import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const dateRangeFieldsPreviewStyles = {
  // Leaves room on the left for the calendar.
  page: style({ justifyContent: 'center' }),
  panel: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[3],
    width: '15rem',
    padding: vars.space[4],
  }),
};
