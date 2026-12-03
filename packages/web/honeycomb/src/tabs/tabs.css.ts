import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { focusRing } from '../styles/focus';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import * as reset from '../styles/reset.css';

// The divider is drawn inside the list's bottom edge, so the active tab's bar sits on top of it.
export const underlineList = style([
  reset.box,
  layered({
    display: 'flex',
    gap: vars.space[5],
    boxShadow: `inset 0 -1px 0 ${vars.border.default}`,
  }),
]);

export const underlineTab = style([
  reset.box,
  layered({
    ...typography.control,
    ...focusRing,
    ...transition('color', 'border-color'),
    display: 'inline-flex',
    flex: 'none',
    alignItems: 'center',
    gap: vars.space[1.5],
    paddingBlock: vars.space[2],
    borderBottom: '2px solid transparent',
    color: vars.text.secondary,
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    userSelect: 'none',
    selectors: {
      ...focusRing.selectors,
      '&[data-active]': { borderBottomColor: vars.accent.line, color: vars.text.primary },
      '&[data-disabled]': { color: vars.text.disabled, cursor: 'not-allowed' },
    },
  }),
]);

export const panel = style([reset.box, layered({ outline: 'none' })]);
