import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { resetStyles } from '../../../styles/reset.css';

export const tabsStyles = {
  /** The tabs and, under them, what the picked tab shows. */
  root: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[4] }),
  ]),

  // The divider is drawn inside the list's bottom edge, so the active tab's bar sits on top of it.
  underlineList: style([
    resetStyles.box,
    layered({
      position: 'relative',
      display: 'flex',
      gap: vars.space[5],
      boxShadow: `inset 0 -1px 0 ${vars.border.default}`,
    }),
  ]),

  // One bar per list, placed under the active tab with the `--active-tab-*` variables Base UI sets,
  // so it slides when the selection changes.
  underlineBar: style([
    resetStyles.box,
    layered({
      ...transition('transform', 'width'),
      position: 'absolute',
      bottom: 0,
      left: 0,
      width: 'var(--active-tab-width)',
      height: '2px',
      transform: 'translateX(var(--active-tab-left))',
      background: vars.accent.line,
      pointerEvents: 'none',
    }),
  ]),

  underlineTab: style([
    resetStyles.box,
    layered({
      ...typography.control,
      ...focusRing,
      ...transition('color'),
      display: 'inline-flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[1.5],
      paddingBlock: vars.space[2],
      // Room for the bar, which is its own element.
      paddingBlockEnd: `calc(${vars.space[2]} + 2px)`,
      color: vars.text.secondary,
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      userSelect: 'none',
      selectors: {
        ...focusRing.selectors,
        '&:hover:not([data-active], [data-disabled])': { color: vars.text.primary },
        '&[data-active]': { color: vars.text.primary },
        '&[data-disabled]': { color: vars.text.disabled, cursor: 'not-allowed' },
      },
    }),
  ]),

  panel: style([resetStyles.box, layered({ outline: 'none' })]),
};
