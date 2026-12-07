import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const filterMenuPreviewStyles = {
  page: style({ padding: vars.space[8], color: vars.text.primary }),
  // Stands in for a SavedFilterList until it is built.
  stand: style({ width: '12rem', padding: vars.space[2] }),
};
