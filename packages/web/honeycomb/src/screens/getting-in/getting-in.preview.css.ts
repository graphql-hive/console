import { vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';

export const gettingInPreviewStyles = {
  // The columns of Page / Entry (400) and Page / Focus (480), with room for a card's shadow.
  column: styleVariants({ entry: '25rem', focus: '30rem' }, width => ({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    width,
    maxWidth: '100%',
    marginInline: 'auto',
    padding: `${vars.space[12]} 0`,
  })),

  // Fills foundry's full-screen canvas, which centers what it holds, and doesn't grow with the page.
  frame: style({ alignSelf: 'stretch', minHeight: 0, overflow: 'hidden' }),
};
