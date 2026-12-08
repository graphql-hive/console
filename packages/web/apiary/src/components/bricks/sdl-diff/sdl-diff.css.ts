import { style, textStyles, themeContract } from '../../../theme';

export const sdlDiffStyles = {
  notice: style({
    flex: 1,
    padding: themeContract.px[16],
    ...textStyles.bodyDense,
    color: themeContract.text.secondary,
  }),
};
