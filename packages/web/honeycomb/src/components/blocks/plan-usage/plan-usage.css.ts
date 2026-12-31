import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const planUsageStyles = {
  range: style([resetStyles.box, layered({ display: 'flex' })]),
};
