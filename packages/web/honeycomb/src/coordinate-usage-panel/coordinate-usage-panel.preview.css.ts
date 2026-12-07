import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const coordinateUsagePanelPreviewStyles = {
  page: style({ padding: vars.space[8], color: vars.text.primary }),
  row: style({ display: 'flex', alignItems: 'start', gap: vars.space[10] }),
  // Figma draws the panel 380px wide.
  panel: style({ width: '23.75rem', flex: 'none' }),
  squeezed: style({ width: '17.5rem' }),
};
