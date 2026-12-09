import { style } from '@vanilla-extract/css';

export const fixtureShellStyles = {
  shell: style({
    // Fills foundry's full-screen canvas, which centers what it holds, and doesn't grow with the page.
    alignSelf: 'stretch',
    minHeight: 0,
    overflow: 'hidden',
  }),
};
