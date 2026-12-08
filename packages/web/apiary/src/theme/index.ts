// Global styles
import './global-styles.css';
// Fonts
import './fonts.css';

// import and reexport VE bits (we'll manage all VE bits here in style)
export { recipe, type RecipeVariants } from '@vanilla-extract/recipes';
export { globalStyle, keyframes, style } from '@vanilla-extract/css';

// Theme contract and implementations
export { themeContract } from './theme-contract.css';
export { lightTheme, darkTheme } from './themes.css';
export { textStyles } from './text-styles';
