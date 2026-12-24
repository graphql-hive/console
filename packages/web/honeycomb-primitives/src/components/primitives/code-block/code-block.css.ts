import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

export const codeBlockStyles = {
  root: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[2.5],
      padding: vars.space[3],
      borderRadius: vars.radius.lg,
      background: vars.bg.surface,
      boxShadow: vars.shadow.card,
    }),
  ]),

  header: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: vars.space[2],
      minHeight: '1.75rem',
    }),
  ]),

  fileName: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, color: vars.text.primary }),
  ]),

  code: style([
    resetStyles.box,
    layered({
      ...typography.code,
      display: 'grid',
      gridTemplateColumns: 'max-content minmax(0, 1fr)',
      paddingBlock: vars.space[3],
      paddingInline: '0.875rem',
      borderRadius: vars.radius.md,
      background: vars.bg.inset,
      color: vars.syntax.punctuation,
      overflowX: 'auto',
    }),
  ]),

  number: style([
    resetStyles.box,
    layered({
      minWidth: vars.space[6],
      color: vars.text.disabled,
      userSelect: 'none',
    }),
  ]),

  line: style([resetStyles.box, layered({ whiteSpace: 'pre' })]),
};
