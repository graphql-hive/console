import { typography, vars } from '@graphql-hive/design-tokens';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column', minWidth: 0 } as const;
const row = { display: 'flex', alignItems: 'center', minWidth: 0 } as const;

const box = (rule: Parameters<typeof layered>[0]) => style([resetStyles.box, layered(rule)]);

export const typeHeadStyles = {
  root: box({ ...column, gap: vars.space[5] }),
  identity: box({ ...column, gap: vars.space[3] }),
  overline: box({ ...row, flexWrap: 'wrap', gap: vars.space[2] }),
  kind: box({ ...typography.overline, color: vars.text.tertiary }),
  signature: box({ ...row, ...typography.code, gap: '0.625rem', margin: 0 }),
  keyword: box({ color: vars.syntax.keyword }),
  name: box({ color: vars.text.primary }),
  implements: box({ color: vars.text.secondary }),
  description: box({
    ...typography.voiceLede,
    maxWidth: '42.5rem',
    margin: 0,
    color: vars.text.secondary,
  }),
};

export const typeFieldsStyles = {
  toggles: box({ ...row, gap: vars.space[5] }),
  content: box({ ...column, gap: vars.space[4] }),

  // In a column too narrow for it, the signature is cut off and never runs under the next cell.
  signature: box({ ...column, width: '100%', overflow: 'hidden' }),
  argument: box({ paddingInlineStart: vars.space[6] }),
  quiet: box({ opacity: 0.5 }),
  line: box({ ...row, minHeight: vars.space[5] }),
  name: box({ ...typography.codeSmall, flex: 'none', color: vars.text.primary }),
  struck: box({ textDecoration: 'line-through' }),
  colon: box({
    ...typography.codeSmall,
    flex: 'none',
    paddingInlineEnd: '0.4375rem',
    color: vars.text.tertiary,
  }),
  type: box({ ...typography.codeSmall, flex: 'none', color: vars.syntax.type }),
  // Above the row's link, so a label with a tip takes its own hover and focus.
  extra: box({
    position: 'relative',
    zIndex: 1,
    display: 'inline-flex',
    flex: 'none',
    paddingInlineStart: '0.625rem',
  }),
  tip: style([
    resetStyles.box,
    focusRing,
    layered({
      display: 'inline-flex',
      padding: 0,
      border: 0,
      borderRadius: vars.radius.xs,
      background: 'none',
      color: 'inherit',
      font: 'inherit',
      cursor: 'default',
    }),
  ]),
  marker: box({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '1.625rem',
    height: vars.space[5],
    borderRadius: vars.radius.xs,
    background: vars.fill.neutral,
    boxShadow: edge(vars.border.default),
    color: vars.text.secondary,
  }),
  description: box({
    ...typography.voiceBodyDense,
    display: 'block',
    paddingBlockStart: vars.space[1],
    color: vars.text.tertiary,
  }),
  end: box({ display: 'flex', justifyContent: 'flex-end', width: '100%' }),
};

export const coordinateUsageStyles = {
  root: box({ ...column, gap: vars.space[2] }),
  tray: box({
    borderRadius: vars.radius.lg,
    background: vars.bg.inset,
    boxShadow: edge(vars.border.subtle),
  }),
  halves: box({
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    alignItems: 'start',
    gap: vars.space[8],
  }),
  stacked: box({ ...column, gap: vars.space[2] }),
  empty: box({ padding: vars.space[3] }),
  who: box({ ...column, alignItems: 'flex-start', gap: vars.space[3] }),
  headline: box({ ...typography.title, margin: 0, color: vars.text.primary }),
  actions: box({ ...row, flexWrap: 'wrap', columnGap: vars.space[4], rowGap: vars.space[2] }),
  publishedBy: box({ ...column, gap: vars.space[2.5], paddingBlockStart: vars.space[2] }),
  owner: box({ ...row, gap: vars.space[2] }),
  ownerNote: box({ ...typography.bodyDense, minWidth: 0, color: vars.text.secondary }),
  pairs: box({
    ...row,
    flexWrap: 'wrap',
    gap: vars.space[1],
    margin: 0,
    padding: 0,
    listStyle: 'none',
  }),
  pair: box({ display: 'flex' }),
  summary: box({
    ...typography.voiceBodyDense,
    maxWidth: '47.5rem',
    margin: 0,
    color: vars.text.tertiary,
  }),
  operations: box({ ...column, gap: vars.space[3] }),
  note: box({
    ...column,
    ...typography.voiceBodyDense,
    alignItems: 'flex-start',
    gap: vars.space[2],
    paddingBlockEnd: vars.space[0.5],
    color: vars.text.secondary,
  }),
  clients: box({ ...column }),
};

export const coordinateHoverCardStyles = {
  root: box({
    ...column,
    gap: '0.625rem',
    width: '22.5rem',
    paddingBlock: '0.875rem',
    paddingInline: vars.space[4],
  }),
  head: box({ ...row, flexWrap: 'wrap', gap: vars.space[2] }),
  overline: box({ ...typography.overline, color: vars.text.tertiary }),
  coordinate: box({ ...typography.code, color: vars.text.primary, overflowWrap: 'anywhere' }),
  body: box({ ...typography.voiceBodyDense, margin: 0, color: vars.text.secondary }),
  metadata: box({ ...row, flexWrap: 'wrap', gap: vars.space[1] }),
  links: box({ ...row, flexWrap: 'wrap', columnGap: vars.space[5], rowGap: vars.space[1] }),
};
