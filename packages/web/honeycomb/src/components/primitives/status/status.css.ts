import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { dotStyles } from '../../../styles/dot.css';
import { resetStyles } from '../../../styles/reset.css';

export const statusStyles = {
  status: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      gap: vars.space[1.5],
      color: vars.text.primary,
      maxWidth: '100%',
      whiteSpace: 'nowrap',
    }),
  ]),

  // A word with no room is cut with an ellipsis, not pushed out of its row.
  label: style([
    resetStyles.box,
    layered({ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }),
  ]),

  hidden: style(
    layered({
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      clipPath: 'inset(50%)',
    }),
  ),

  dot: styleVariants(
    {
      success: vars.status.success,
      // The lighter amber, so a warning dot can be told apart from a danger dot beside it.
      warning: vars.status.warningFill,
      danger: vars.status.danger,
      info: vars.status.info,
      neutral: vars.text.tertiary,
    },
    background => [dotStyles.dot, layered({ background })],
  ),
};
