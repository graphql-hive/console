import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import * as reset from '../styles/reset.css';

export const facts = style([
  reset.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2.5] }),
]);

export const row = style([
  reset.box,
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[3], minHeight: '1.5rem' }),
]);

export const label = style([
  reset.box,
  layered({ ...typography.bodyDense, flex: '1 1 auto', minWidth: 0, color: vars.text.secondary }),
]);

const valueBase = style([
  reset.box,
  layered({
    flex: '0 1 auto',
    minWidth: 0,
    color: vars.text.primary,
    textAlign: 'end',
    overflowWrap: 'anywhere',
  }),
]);

export const value = styleVariants({
  text: [valueBase, layered(typography.bodyDense)],
  code: [valueBase, layered(typography.codeSmall)],
});
