import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style, styleVariants } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column', minWidth: 0 } as const;

// Past the caret and its gap, then one step in from the group's name.
const underGroup = `calc(${vars.space[4]} + ${vars.space[4]} + ${vars.space[3]})`;

const name = [resetStyles.box, layered({ ...typography.body, ...truncate, minWidth: 0 })];

export const membershipStyles = {
  // The controls and the block they filter.
  root: style([resetStyles.box, layered({ ...column, gap: vars.space[4] })]),

  search: style([resetStyles.box, layered({ width: '20rem', maxWidth: '100%' })]),

  // The notice and the table under a block's head.
  content: style([resetStyles.box, layered({ ...column, gap: vars.space[4] })]),

  // A name with what marks it: an avatar before, a sign-in icon and tags after.
  nameCell: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[1.5], minWidth: 0 }),
  ]),

  // As tall as a row's "more" button, so a row without one keeps the height of its neighbors.
  memberCell: style([resetStyles.box, layered({ minHeight: vars.space[7] })]),

  name: styleVariants({
    default: [...name, layered({ color: vars.text.primary })],
    off: [...name, layered({ color: vars.text.tertiary })],
  }),

  mark: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', color: vars.text.secondary }),
  ]),

  caret: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', color: vars.text.secondary }),
  ]),

  // A group's roles sit flush under its row, in from the caret. The Table pads a row's detail;
  // these rows bring their own.
  groupRoles: style([
    resetStyles.box,
    layered({
      ...column,
      marginBlock: `calc(-1 * ${vars.space[3]}) calc(-1 * ${vars.space[4]})`,
    }),
  ]),

  groupRoleList: style([resetStyles.box, layered({ ...column, listStyle: 'none' })]),

  groupRole: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      minHeight: '2.5rem',
      paddingBlock: vars.space[1.5],
      paddingInlineStart: underGroup,
    }),
  ]),

  groupRoleScope: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, flex: 1, minWidth: 0, color: vars.text.secondary }),
  ]),

  groupRoleActions: style([resetStyles.box, layered({ display: 'flex', flex: 'none' })]),

  groupAdd: style([
    resetStyles.box,
    layered({
      display: 'flex',
      paddingBlock: `${vars.space[2]} ${vars.space[3]}`,
      paddingInlineStart: underGroup,
    }),
  ]),
};
