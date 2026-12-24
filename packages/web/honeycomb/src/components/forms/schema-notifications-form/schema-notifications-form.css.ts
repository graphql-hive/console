import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const schemaNotificationsFormStyles = {
  link: style([resetStyles.box, layered({ display: 'flex' })]),
};
