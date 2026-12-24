import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { savedNote } from '@graphql-hive/honeycomb-primitives/styles/saved-note.css';
import { style } from '@vanilla-extract/css';

const box = (rule: Parameters<typeof layered>[0]) => style([resetStyles.box, layered(rule)]);

export const policyTableStyles = {
  ruleName: box({ ...typography.codeSmall, color: vars.text.primary }),
  ruleDescription: box({ ...typography.bodyDense, color: vars.text.secondary }),
  ruleNote: box({ ...typography.bodyDense, color: vars.text.tertiary }),

  off: box({ ...typography.bodyDense, color: vars.text.tertiary }),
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
  optionName: box({ ...typography.codeSmall, color: vars.text.secondary }),

  textField: box({ width: '18.75rem', maxWidth: '100%' }),
  listField: box({ width: '18.75rem', maxWidth: '100%' }),

  json: box({ flex: 1, minWidth: 0 }),
};
