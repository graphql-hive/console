import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const singleSignOnStyles = {
  start: style([resetStyles.box, layered({ display: 'flex', alignSelf: 'flex-start' })]),

  url: style([resetStyles.box, layered({ width: '32.5rem', maxWidth: '100%' })]),

  role: style([resetStyles.box, layered({ width: '25rem', maxWidth: '100%' })]),
};
