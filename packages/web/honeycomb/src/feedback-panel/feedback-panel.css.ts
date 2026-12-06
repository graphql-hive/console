import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { truncate } from '../styles/truncate';
import { resetStyles } from '../styles/reset.css';

const panel = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    width: '25rem',
    maxHeight: 'var(--available-height)',
  }),
]);

const body = style([
  resetStyles.box,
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

const form = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: vars.space[3] }),
]);

const prompt = style([
  resetStyles.box,
  layered({ ...typography.bodyDense, color: vars.text.secondary }),
]);

const kind = style([resetStyles.box, layered({ display: 'flex' })]);

const context = style([
  resetStyles.box,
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

const actions = style([
  resetStyles.box,
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[3] }),
]);

const reply = style([
  resetStyles.box,
  layered({
    ...typography.help,
    flex: 1,
    minWidth: 0,
    ...truncate,
    color: vars.text.tertiary,
  }),
]);

const publicIssue = style([
  resetStyles.box,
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

export const feedbackPanelStyles = {
  panel,
  body,
  form,
  prompt,
  kind,
  context,
  actions,
  reply,
  publicIssue,
};
