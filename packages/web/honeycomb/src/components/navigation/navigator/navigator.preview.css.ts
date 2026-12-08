import { style } from '@vanilla-extract/css';

export const navigatorPreviewStyles = {
  // The canvas centers a preview. The panel is 880px wide, so the trigger sits at the start.
  stage: style({ width: '100%', minHeight: '34rem', alignContent: 'start' }),
};
