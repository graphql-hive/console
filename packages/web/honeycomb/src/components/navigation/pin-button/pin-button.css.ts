import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

export const pinButtonStyles = {
  /** On top of the floating menu surface: each of the two things the popup shows has its own box. */
  popup: style([
    layered({
      selectors: {
        '&[data-showing="confirmation"]': {
          display: 'flex',
          alignItems: 'center',
          gap: vars.space[2.5],
          width: '22.875rem',
          paddingBlock: vars.space[1.5],
          paddingInline: `${vars.space[3]} ${vars.space[1.5]}`,
        },
        '&[data-showing="groups"]': {
          display: 'flex',
          flexDirection: 'column',
          gap: vars.space[0.5],
          width: '18.75rem',
        },
      },
    }),
  ]),

  pin: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', color: vars.text.secondary }),
  ]),

  /** Change and Unpin, with no gap: the ghost buttons' padding spaces them. */
  actions: style([resetStyles.box, layered({ display: 'flex', flex: 'none' })]),

  text: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 1, flexDirection: 'column', minWidth: 0 }),
  ]),

  message: style([
    resetStyles.box,
    layered({ ...typography.bodyDenseStrong, ...truncate, color: vars.text.primary }),
  ]),

  page: style([
    resetStyles.box,
    layered({ ...typography.help, ...truncate, color: vars.text.secondary }),
  ]),

  listScroll: style(layered({ maxHeight: '16rem' })),

  list: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[0.5],
      outline: 0,
    }),
  ]),

  /** Holds the lead's 16px when a row has no check, so the names line up. */
  lead: style([resetStyles.box, layered({ flex: 'none', width: '1rem', height: '1rem' })]),

  name: style([
    resetStyles.box,
    layered({
      ...typography.body,
      flex: 1,
      minWidth: 0,
      outline: 0,
      color: vars.text.primary,
      selectors: {
        '&::placeholder': { color: vars.text.tertiary },
      },
    }),
  ]),
};
