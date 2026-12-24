import { typography, vars } from '@graphql-hive/design-tokens';
import { createVar, fallbackVar, style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { truncate } from '../../../styles/truncate';
import { resetStyles } from '../../../styles/reset.css';

/** How far the link's click target stops short of the row's end. A row sets it; 0 otherwise. */
export const rowTitleInsetEnd = createVar();

const faces = {
  heading: typography.heading,
  title: typography.title,
  bodyDense: typography.bodyDense,
  code: typography.code,
  codeSmall: typography.codeSmall,
};

const base = style([
  resetStyles.box,
  layered({ ...truncate, maxWidth: '100%', color: vars.text.primary }),
]);

// The whole row is the link's click target; the link itself stays where its text is.
const link = style(
  layered({
    outline: 0,
    textDecorationLine: 'none',
    selectors: {
      '&::after': {
        content: '',
        position: 'absolute',
        inset: 0,
        insetInlineEnd: fallbackVar(rowTitleInsetEnd, '0px'),
      },
      '&:hover': { textDecorationLine: 'underline' },
      '&:focus-visible::after': {
        outline: `2px solid ${vars.focus.ring}`,
        outlineOffset: '2px',
        borderRadius: vars.radius.sm,
      },
    },
  }),
);

export const rowTitleStyles = {
  text: styleVariants(faces, face => [base, layered(face)]),
  link: styleVariants(faces, face => [base, link, layered(face)]),
};
