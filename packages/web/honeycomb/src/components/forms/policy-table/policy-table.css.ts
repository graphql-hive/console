import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { savedNote } from '@graphql-hive/honeycomb-primitives/styles/saved-note.css';
import { style } from '@vanilla-extract/css';

const box = (rule: Parameters<typeof layered>[0]) => style([resetStyles.box, layered(rule)]);

export const policyTableStyles = {
  rule: box({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5], minWidth: 0 }),
  ruleName: box({ ...typography.codeSmall, color: vars.text.primary }),
  ruleDescription: box({ ...typography.bodyDense, color: vars.text.secondary }),
  ruleNote: box({ ...typography.bodyDense, color: vars.text.tertiary }),

  off: box({ ...typography.bodyDense, color: vars.text.tertiary }),

  severity: box({ display: 'flex', alignItems: 'center', gap: vars.space[2] }),
  saved: savedNote,

  // Lines up under the Rule column: past the checkbox and its gap, on top of the row's own inset.
  options: box({
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: `${vars.space[4]} ${vars.space[12]}`,
    paddingInlineStart: vars.space[10],
  }),

  // Four to a column, then the next column, as Figma lists a rule's kinds.
  checks: box({
    display: 'grid',
    gridAutoFlow: 'column',
    gridTemplateRows: 'repeat(4, auto)',
    gap: `${vars.space[2]} ${vars.space[12]}`,
  }),
  checkName: box({ ...typography.codeSmall, color: vars.text.primary }),

  named: box({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: vars.space[1.5],
    minWidth: 0,
  }),
  optionName: box({ ...typography.codeSmall, color: vars.text.secondary }),

  textField: box({ width: '18.75rem', maxWidth: '100%' }),
  listField: box({ width: '18.75rem', maxWidth: '100%' }),
  tags: box({ display: 'flex', flexWrap: 'wrap', gap: vars.space[1] }),

  json: box({ flex: 1, minWidth: 0 }),
};
