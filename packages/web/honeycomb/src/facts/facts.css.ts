import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

const facts = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2.5] }),
]);

const row = style([
  resetStyles.box,
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[3], minHeight: '1.5rem' }),
]);

const label = style([
  resetStyles.box,
  layered({ ...typography.bodyDense, flex: '1 1 auto', minWidth: 0, color: vars.text.secondary }),
]);

const valueBase = style([
  resetStyles.box,
  layered({
    flex: '0 1 auto',
    minWidth: 0,
    color: vars.text.primary,
    textAlign: 'end',
    overflowWrap: 'anywhere',
  }),
]);

const value = styleVariants({
  text: [valueBase, layered(typography.bodyDense)],
  code: [valueBase, layered(typography.codeSmall)],
});

export const factsStyles = { facts, row, label, value };
