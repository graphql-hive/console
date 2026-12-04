import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import * as reset from '../styles/reset.css';

/** On top of the floating menu surface: each of the two things the popup shows has its own box. */
export const popup = style([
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

export const pin = style([
  reset.box,
  layered({ display: 'flex', flex: 'none', color: vars.text.secondary }),
]);

export const text = style([
  reset.box,
  layered({ display: 'flex', flex: 1, flexDirection: 'column', minWidth: 0 }),
]);

const line = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

export const message = style([
  reset.box,
  layered({ ...typography.bodyDenseStrong, ...line, color: vars.text.primary }),
]);

export const page = style([
  reset.box,
  layered({ ...typography.help, ...line, color: vars.text.secondary }),
]);

export const list = style([
  reset.box,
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
export const lead = style([reset.box, layered({ flex: 'none', width: '1rem', height: '1rem' })]);

export const name = style([
  reset.box,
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
