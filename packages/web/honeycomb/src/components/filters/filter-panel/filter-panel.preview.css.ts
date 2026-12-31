import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const filterPanelPreviewStyles = {
  page: style({
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'start',
    gap: vars.space[8],
    padding: vars.space[8],
    color: vars.text.primary,
  }),
  // Stands in for the popover a panel opens in.
  surface: style({
    borderRadius: vars.radius.lg,
    background: vars.bg.raised,
    boxShadow: vars.shadow.popover,
    overflow: 'hidden',
  }),
};
