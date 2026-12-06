import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

const top = '8.75rem';

const popup = style([
  resetStyles.box,
  layered({
    position: 'fixed',
    top,
    left: '50%',
    translate: '-50% 0',
    display: 'flex',
    flexDirection: 'column',
    width: `min(40rem, calc(100vw - 2 * ${vars.space[4]}))`,
    maxWidth: 'none',
    maxHeight: `calc(100dvh - ${top} - ${vars.space[4]})`,
    transformOrigin: 'top center',
  }),
]);

const head = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flex: 'none',
    alignItems: 'center',
    gap: vars.space[3],
    paddingBlockStart: vars.space[4],
    // The rule sits under the padding, as Figma's stroke does.
    paddingBlockEnd: `calc(${vars.space[4]} + 1px)`,
    // The body's padding plus a row's, so the title lines up with the row labels.
    paddingInline: `calc(${vars.space[2]} + ${vars.space[2.5]})`,
    boxShadow: `inset 0 -1px 0 ${vars.border.subtle}`,
  }),
]);

const title = style([
  resetStyles.box,
  layered({ ...typography.heading, flex: 1, minWidth: 0, color: vars.text.primary }),
]);

const body = style([
  resetStyles.box,
  layered({
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(15rem, 1fr))',
    alignItems: 'start',
    gap: vars.space[4],
    paddingBlock: `${vars.space[1]} ${vars.space[2]}`,
    paddingInline: vars.space[2],
    overflowY: 'auto',
  }),
]);

const group = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5] }),
]);

const row = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    paddingBlock: vars.space[1.5],
    paddingInline: vars.space[2.5],
  }),
]);

const label = style([
  resetStyles.box,
  layered({ ...typography.body, flex: 1, minWidth: 0, color: vars.text.primary }),
]);

const keys = style([resetStyles.box, layered({ display: 'flex', flex: 'none' })]);

export const shortcutsListStyles = { popup, head, title, body, group, row, label, keys };
