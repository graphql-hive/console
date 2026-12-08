import { style, themeContract } from '../../theme';

export const runButtonStyles = {
  // A pre rather than an Editor: this can be dropped anywhere, including where
  // no ThemeProvider is in scope, and it keeps CodeMirror out of the bundle.
  result: style({
    margin: 0,
    maxHeight: 320,
    maxWidth: 480,
    overflow: 'auto',
    fontSize: themeContract.px[11],
    color: themeContract.text.secondary,
  }),

  error: style({
    margin: 0,
    maxWidth: 480,
    color: themeContract.status.danger,
    fontSize: themeContract.px[11],
  }),
};
