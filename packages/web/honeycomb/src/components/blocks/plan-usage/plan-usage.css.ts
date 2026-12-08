import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

export const planUsageStyles = {
  root: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3], minWidth: 0 }),
  ]),

  range: style([resetStyles.box, layered({ display: 'flex' })]),
};
