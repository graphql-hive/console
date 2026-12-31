import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const roleAccessStyles = {
  // The segments hug their labels at the start of the field.
  segments: style([resetStyles.box, layered({ display: 'flex' })]),
};
