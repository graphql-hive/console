import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { steadyTransition, transition } from '../../../styles/motion';
import { truncate } from '../../../styles/truncate';
import { resetStyles } from '../../../styles/reset.css';

const documentItem = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flex: 'none',
    alignItems: 'center',
    gap: vars.space[1.5],
    paddingInline: vars.space[3],
    borderStartStartRadius: vars.radius.md,
    borderStartEndRadius: vars.radius.md,
    selectors: {
      // An edge on three sides: the fourth is open to the surface under the strip.
      '&:has(input)': { paddingInline: vars.space[1] },
      '&:has([data-active])': {
        background: vars.bg.surface,
        boxShadow: `inset 0 1px 0 ${vars.border.subtle}, inset 1px 0 0 ${vars.border.subtle}, inset -1px 0 0 ${vars.border.subtle}`,
      },
    },
  }),
]);

const iconTab = style([
  resetStyles.box,
  layered({
    ...typography.bodyDenseStrong,
    ...focusRing,
    ...transition('color'),
    position: 'relative',
    display: 'inline-flex',
    flex: 'none',
    alignItems: 'center',
    color: vars.text.tertiary,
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
]);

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

  /** No gap: the active document tab joins what it shows. */
  documentRoot: style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column' })]),

  documentStrip: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[0.5],
      height: '2.5625rem',
      paddingBlockStart: vars.space[1.5],
      paddingInline: `${vars.space[1.5]} ${vars.space[2]}`,
      background: vars.bg.inset,
      boxShadow: `inset 0 -1px 0 ${vars.border.subtle}`,
    }),
  ]),

  // A raised button on the strip, as wide as its name up to 12.5rem.
  documentPicker: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...transition('background-color'),
      display: 'inline-flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[1.5],
      maxWidth: '12.5rem',
      height: '1.75rem',
      marginBlockEnd: vars.space[1.5],
      marginInlineEnd: vars.space[1],
      paddingInline: `${vars.space[2]} ${vars.space[1]}`,
      borderRadius: vars.radius.md,
      background: vars.bg.surface,
      boxShadow: vars.shadow.lift,
      color: vars.text.tertiary,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&:hover': { background: vars.bg.hover },
      },
    }),
  ]),

  documentPickerTitle: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, ...truncate, color: vars.text.primary }),
  ]),

  documentPickerDetail: style([
    resetStyles.box,
    layered({ ...typography.label, ...truncate, flex: 'none', color: vars.text.secondary }),
  ]),

  documentScroll: style([
    resetStyles.box,
    // Takes the room that is left, so what follows the tabs sits at the strip's end.
    layered({
      position: 'relative',
      display: 'flex',
      flex: '1 1 0',
      alignSelf: 'stretch',
      minWidth: 0,
    }),
  ]),

  documentList: style([
    resetStyles.box,
    layered({
      display: 'flex',
      gap: vars.space[0.5],
      overflowX: 'auto',
      scrollbarWidth: 'none',
      selectors: { '&::-webkit-scrollbar': { display: 'none' } },
    }),
  ]),

  documentFade: style([
    resetStyles.box,
    layered({
      position: 'absolute',
      insetBlock: 0,
      insetInlineEnd: 0,
      width: '2rem',
      background: `linear-gradient(to right, transparent, ${vars.bg.inset})`,
      pointerEvents: 'none',
    }),
  ]),

  documentItem,

  documentTab: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      ...focusRing,
      ...transition('color'),
      display: 'inline-flex',
      alignItems: 'center',
      alignSelf: 'stretch',
      gap: vars.space[1.5],
      color: vars.text.secondary,
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      userSelect: 'none',
      selectors: {
        ...focusRing.selectors,
        [`${documentItem}:hover &:not([data-disabled])`]: { color: vars.text.primary },
        '&[data-active]': { color: vars.text.primary },
        '&[data-disabled]': { color: vars.text.disabled, cursor: 'not-allowed' },
      },
    }),
  ]),

  // The tab stays in the list while its name is edited, so the list keeps its selection.
  documentTabEditing: style(layered({ display: 'none' })),

  documentRename: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', width: '9.375rem' }),
  ]),

  unsaved: style([
    resetStyles.box,
    layered({
      flex: 'none',
      width: '0.375rem',
      height: '0.375rem',
      borderRadius: '50%',
      background: vars.accent.line,
    }),
  ]),

  // Pulled into the item's end padding, which is 6px beside an x and 12px without one. A grid
  // column from 0fr to 1fr, so the tab widens as the x fades in.
  documentClose: style([
    resetStyles.box,
    layered({
      ...steadyTransition('grid-template-columns', 'opacity', 'visibility'),
      display: 'grid',
      gridTemplateColumns: '0fr',
      marginInlineEnd: `calc(-1 * ${vars.space[1.5]})`,
      // Clipped while hidden, so an x that is not showing adds no width to scroll to.
      overflow: 'hidden',
      opacity: 0,
      visibility: 'hidden',
      selectors: {
        [`${documentItem}:is(:hover, :focus-within, [data-confirming], :has([data-active])) &`]: {
          gridTemplateColumns: '1fr',
          overflow: 'visible',
          opacity: 1,
          visibility: 'visible',
        },
      },
    }),
  ]),

  // Not clipped, so the button's focus ring shows.
  documentCloseButton: style([resetStyles.box, layered({ display: 'flex', minWidth: 0 })]),

  closeConfirm: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[1],
      width: 'min(19rem, var(--available-width))',
      padding: vars.space[1.5],
    }),
  ]),

  closeConfirmTitle: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.primary }),
  ]),

  closeConfirmBody: style([
    resetStyles.box,
    layered({ ...typography.help, color: vars.text.secondary }),
  ]),

  closeConfirmActions: style([
    resetStyles.box,
    layered({
      display: 'flex',
      justifyContent: 'flex-end',
      gap: vars.space[2],
      marginBlockStart: vars.space[2.5],
    }),
  ]),

  iconList: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[3.5] }),
  ]),

  iconTab,

  // A grid column from 0fr to 1fr, so the label's width can animate. It stays in the page at no
  // width, so a tab that shows only its icon keeps its name for assistive technology.
  iconLabel: style([
    resetStyles.box,
    layered({
      ...steadyTransition('grid-template-columns', 'opacity'),
      display: 'grid',
      gridTemplateColumns: '0fr',
      opacity: 0,
      selectors: {
        [`${iconTab}[data-active] &`]: { gridTemplateColumns: '1fr', opacity: 1 },
      },
    }),
  ]),

  // The gap to the icon is inside the clipped box, so it closes with the label.
  iconLabelText: style([
    resetStyles.box,
    layered({ minWidth: 0, overflow: 'hidden', paddingInlineStart: vars.space[1.5] }),
  ]),
};
