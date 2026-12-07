import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const sidePanelPreviewStyles = {
  page: style({ padding: vars.space[8], color: vars.text.primary }),
  beside: style({ display: 'flex', alignItems: 'start', gap: vars.space[6] }),
  list: style({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'start',
    gap: vars.space[2],
  }),
  // A host that gives the panel a height, as a page that doesn't scroll does.
  short: style({ display: 'flex', height: '20rem' }),
};
