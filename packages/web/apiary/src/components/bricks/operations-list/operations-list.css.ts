import { menuStyles } from '@graphql-hive/honeycomb-primitives/components/floating/menu/menu.css';
import { globalStyle } from '@vanilla-extract/css';
import { style, typography, vars } from '../../../theme';

export const operationsListStyles = {
  container: style(
    {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minWidth: 0,
    },
    'operations-list',
  ),

  groups: style(
    {
      display: 'flex',
      flexDirection: 'column',
      gap: '1px',
      minHeight: 0,
      paddingInline: vars.space[1.5],
      overflow: 'auto',
    },
    'operations-list-groups',
  ),

  foot: style(
    {
      ...typography.help,
      display: 'flex',
      flex: 'none',
      flexWrap: 'wrap',
      alignItems: 'baseline',
      gap: `${vars.space[1]} ${vars.space[3]}`,
      marginBlockStart: vars.space[1],
      marginInline: vars.space[1.5],
      padding: vars.space[2],
      borderBlockStart: `1px solid ${vars.border.subtle}`,
      color: vars.text.tertiary,
    },
    'operations-list-foot',
  ),

  search: style(
    {
      flex: 'none',
      padding: `${vars.space[1]} ${vars.space[1.5]} 0`,
      borderBottom: `1px solid ${vars.border.subtle}`,
    },
    'operations-list-search',
  ),

  section: style(
    // The head brings a menu row's inset, which is a touch more than a row here has.
    {
      paddingBlockStart: vars.space[1],
      marginInline: `calc(${vars.space[2]} - ${vars.space[2.5]})`,
    },
    'operations-list-section',
  ),

  message: style(
    { ...typography.bodyDense, padding: vars.space[2], color: vars.text.secondary },
    'operations-list-message',
  ),

  marked: style(
    { display: 'inline-flex', alignItems: 'center', gap: vars.space[1.5] },
    'operations-list-marked',
  ),

  readOnly: style(
    {
      display: 'flex',
      borderRadius: vars.radius.sm,
      selectors: {
        '&:focus-visible': { outline: `2px solid ${vars.focus.ring}`, outlineOffset: 2 },
      },
    },
    'operations-list-read-only',
  ),

  collectionHead: style({ position: 'relative' }, 'operations-list-collection-head'),

  // Its menu or its delete question is showing, so the button stays.
  collectionHeadActive: style({ position: 'relative' }, 'operations-list-collection-head-active'),

  // Over the word "collection", which it stands in for while the heading is hovered or focused.
  collectionMore: style(
    {
      position: 'absolute',
      insetBlock: 0,
      insetInlineEnd: vars.space[1.5],
      display: 'flex',
      alignItems: 'center',
      opacity: 0,
      transition: 'opacity 120ms',
      // Without hover the button could not be found, so it is always there.
      '@media': { '(hover: none)': { opacity: 1 } },
    },
    'operations-list-collection-more',
  ),
};

const { collectionHead, collectionHeadActive, collectionMore } = operationsListStyles;
const shown = [`${collectionHead}:is(:hover, :focus-within)`, collectionHeadActive];

globalStyle(shown.map(head => `${head} ${collectionMore}`).join(', '), { opacity: 1 });
globalStyle(shown.map(head => `${head} ${menuStyles.headMeta}`).join(', '), {
  visibility: 'hidden',
});
globalStyle(
  `${collectionHead} ${menuStyles.headMeta}, ${collectionHeadActive} ${menuStyles.headMeta}`,
  {
    '@media': { '(hover: none)': { visibility: 'hidden' } },
  },
);
