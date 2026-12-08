import { style } from '@vanilla-extract/css';

export const fixtureShellStyles = {
  shell: style({
    width: '100%',
    // The canvas pads previews by 2rem on each side.
    height: 'calc(100vh - 4rem)',
  }),
};
