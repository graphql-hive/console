import { recipe, style, typography, vars } from '../../../theme';

export const schemaTreeStyles = {
  container: style(
    { display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0 },
    'schema-tree-container',
  ),

  header: style(
    {
      display: 'flex',
      // Too narrow for the switch and the buttons on one line, the buttons go under it.
      flexWrap: 'wrap',
      justifyContent: 'flex-end',
      alignItems: 'center',
      gap: vars.space[1.5],
      flex: 'none',
      minHeight: '2.5625rem',
      padding: `${vars.space[1]} ${vars.space[2.5]} ${vars.space[1]} ${vars.space[2]}`,
      borderBottom: `1px solid ${vars.border.subtle}`,
    },
    'schema-tree-header',
  ),

  headerSearch: style({ flex: '1 1 0', minWidth: 0 }, 'schema-tree-header-search'),

  headerSwitch: style({ flex: 'none', marginInlineEnd: 'auto' }, 'schema-tree-header-switch'),

  headerActions: style(
    { display: 'flex', flex: 'none', alignItems: 'center', gap: vars.space[1.5] },
    'schema-tree-header-actions',
  ),

  panel: style({ flex: 1, minHeight: 0, overflow: 'auto' }),

  treeContainer: style(
    { flex: 1, height: '100%', overflow: 'auto', padding: `${vars.space[1.5]} 0` },
    'schema-tree-tree-container',
  ),

  emptyState: style({
    padding: `${vars.space[5]} ${vars.space[3.5]}`,
    ...typography.bodyDense,
    color: vars.text.secondary,
  }),

  treeList: style({ margin: 0, padding: 0, listStyle: 'none' }, 'schema-tree-tree-list'),

  listItem: style(
    {
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[1.5],
      minHeight: '1.625rem',
      paddingInlineEnd: vars.space[3.5],
      // The row is the tree's focus target, so keyboard focus has to be visible
      // on it and not only on the controls inside it.
      outline: 'none',

      selectors: {
        '&:hover': { background: vars.bg.hover },
        '&:focus-visible': {
          outline: `2px solid ${vars.focus.ring}`,
          outlineOffset: -2,
        },
      },
    },
    'schema-tree-list-item',
  ),

  // A button on a row that opens, an empty box of the same size on one that does not.
  listItemCaret: style(
    {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flex: 'none',
      width: '1rem',
      height: '1rem',
      margin: 0,
      padding: 0,
      border: 'none',
      background: 'none',
      color: vars.text.tertiary,
      selectors: {
        'button&': { cursor: 'pointer' },
        'button&:hover': { color: vars.text.primary },
      },
    },
    'schema-tree-list-item-caret',
  ),

  listItemName: recipe(
    {
      base: {
        ...typography.code,
        minWidth: 0,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        color: vars.text.secondary,
      },

      variants: {
        // A field in the active operation.
        active: {
          false: {},
          true: { color: vars.text.primary },
        },
      },
    },
    'schema-tree-list-item-name',
  ),

  // Button reset so a toggleable field name stays a native <button> (keyboard +
  // a11y) while looking exactly like the listItemName span.
  listItemNameButton: style(
    {
      appearance: 'none',
      background: 'none',
      border: 'none',
      margin: 0,
      padding: 0,
      textAlign: 'left',
      cursor: 'pointer',
    },
    'schema-tree-list-item-name-button',
  ),

  listItemTypeLabel: style(
    {
      ...typography.code,
      flex: 'none',
      color: vars.text.tertiary,
      whiteSpace: 'nowrap',
      // Sits outside the name button, so it is never part of the click target.
      pointerEvents: 'none',
    },
    'schema-tree-list-item-type-label',
  ),

  listItemArgumentsLabel: style(
    {
      ...typography.overline,
      color: vars.text.tertiary,
    },
    'schema-tree-list-item-arguments-label',
  ),
};
