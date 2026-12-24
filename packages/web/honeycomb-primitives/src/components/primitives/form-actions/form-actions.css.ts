import { vars } from '@graphql-hive/design-tokens';
import { styleVariants } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

export const formActionsStyles = styleVariants({
  row: [
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'end',
      gap: vars.space[2],
      paddingBlockStart: vars.space[2],
    }),
  ],
  stacked: [
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[4],
      paddingBlockStart: vars.space[1],
    }),
  ],
});
