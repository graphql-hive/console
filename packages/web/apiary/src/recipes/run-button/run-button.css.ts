import { style, vars } from '../../theme';

export const runButtonStyles = {
  // A pre rather than an Editor: it keeps CodeMirror out of the bundle.
  result: style({
    margin: 0,
    maxHeight: 320,
    maxWidth: 480,
    overflow: 'auto',
    fontSize: vars.type.codeSmall.size,
    color: vars.text.secondary,
  }),

  error: style({
    margin: 0,
    maxWidth: 480,
    color: vars.status.danger,
    fontSize: vars.type.help.size,
  }),
};
