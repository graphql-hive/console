import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { focusRing } from '../styles/focus';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import * as reset from '../styles/reset.css';

const truncate = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

export const button = style([
  reset.box,
  layered({
    ...focusRing,
    ...transition('background-color'),
    display: 'inline-flex',
    alignItems: 'center',
    gap: vars.space[1],
    maxWidth: '100%',
    height: '2rem',
    paddingInline: `${vars.space[2.5]} ${vars.space[2]}`,
    borderRadius: vars.radius.md,
    cursor: 'pointer',
    userSelect: 'none',
    selectors: {
      ...focusRing.selectors,
      '&:hover': { background: vars.bg.hover },
      // The button stays filled while the panel it opened is showing.
      '&:is([aria-expanded="true"], [data-popup-open])': { background: vars.fill.neutral },
    },
  }),
]);

const icon = layered({ display: 'flex', flex: 'none' });

export const leadIcon = style([reset.box, icon, layered({ color: vars.text.tertiary })]);

export const targetIcon = style([reset.box, icon, layered({ color: vars.text.secondary })]);

export const project = style([
  reset.box,
  layered({ ...typography.body, ...truncate, color: vars.text.secondary }),
]);

export const separator = style([
  reset.box,
  layered({ ...typography.body, flex: 'none', color: vars.text.tertiary }),
]);

export const target = style([
  reset.box,
  layered({ ...typography.bodyStrong, ...truncate, color: vars.text.primary }),
]);
