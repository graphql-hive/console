import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const createProjectPreviewStyles = {
  form: style({ width: '23.625rem', margin: vars.space[8], color: vars.text.primary }),
};
