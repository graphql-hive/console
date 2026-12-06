import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { truncate } from '../styles/truncate';
import { resetStyles } from '../styles/reset.css';

/** On top of the floating menu surface: each of the two things the popup shows has its own box. */
const popup = style([
  layered({
    selectors: {
      '&[data-showing="confirmation"]': {
        display: 'flex',
        alignItems: 'center',
        gap: vars.space[2.5],
        width: '19.5rem',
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
]);

const pin = style([
  resetStyles.box,
  layered({ display: 'flex', flex: 'none', color: vars.text.secondary }),
]);

const text = style([
  resetStyles.box,
  layered({ display: 'flex', flex: 1, flexDirection: 'column', minWidth: 0 }),
]);

const message = style([
  resetStyles.box,
  layered({ ...typography.bodyDenseStrong, ...truncate, color: vars.text.primary }),
]);

const page = style([
  resetStyles.box,
  layered({ ...typography.help, ...truncate, color: vars.text.secondary }),
]);

const list = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[0.5],
    maxHeight: '16rem',
    overflowY: 'auto',
    outline: 0,
  }),
]);

/** Holds the lead's 16px when a row has no check, so the names line up. */
const lead = style([resetStyles.box, layered({ flex: 'none', width: '1rem', height: '1rem' })]);

const name = style([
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
]);

export const pinButtonStyles = { popup, pin, text, message, page, list, lead, name };
