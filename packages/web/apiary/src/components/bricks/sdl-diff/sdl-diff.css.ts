import { style, typography, vars } from '../../../theme';

export const sdlDiffStyles = {
  notice: style({
    flex: 1,
    padding: vars.space[4],
    ...typography.bodyDense,
    color: vars.text.secondary,
  }),
};
