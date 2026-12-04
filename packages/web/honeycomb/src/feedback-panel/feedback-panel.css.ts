import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import * as reset from '../styles/reset.css';

export const panel = style([
  reset.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    width: '25rem',
    maxHeight: 'var(--available-height)',
  }),
]);

export const body = style([
  reset.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[1],
    minHeight: 0,
    paddingBlock: `${vars.space[2]} ${vars.space[4]}`,
    paddingInline: vars.space[4],
    overflowY: 'auto',
  }),
]);

export const form = style([
  reset.box,
  layered({ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: vars.space[3] }),
]);

export const prompt = style([
  reset.box,
  layered({ ...typography.bodyDense, color: vars.text.secondary }),
]);

export const kind = style([reset.box, layered({ display: 'flex' })]);

export const context = style([
  reset.box,
  layered({
    ...typography.bodyDense,
    display: 'flex',
    alignItems: 'center',
    alignSelf: 'start',
    gap: vars.space[2],
    color: vars.text.secondary,
    cursor: 'pointer',
  }),
]);

export const actions = style([
  reset.box,
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[3] }),
]);

export const reply = style([
  reset.box,
  layered({
    ...typography.help,
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    color: vars.text.tertiary,
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  }),
]);

export const note = style([reset.box, layered({ ...typography.help, color: vars.text.tertiary })]);

export const publicIssue = style([
  reset.box,
  layered({
    ...typography.help,
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2],
    paddingTop: vars.space[3],
    boxShadow: `inset 0 1px 0 ${vars.border.subtle}`,
    color: vars.text.tertiary,
  }),
]);
