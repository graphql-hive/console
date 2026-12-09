import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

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

export const factsStyles = {
  facts: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2.5] }),
  ]),

  dense: style(layered({ gap: vars.space[1] })),

  row: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[3], minHeight: '1.5rem' }),
  ]),

  label: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, flex: '1 1 auto', minWidth: 0, color: vars.text.secondary }),
  ]),

  value: styleVariants({
    text: [valueBase, layered(typography.bodyDense)],
    code: [valueBase, layered(typography.codeSmall)],
  }),
};
