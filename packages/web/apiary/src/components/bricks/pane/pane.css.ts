import { recipe, style, typography, vars, type RecipeVariants } from '../../../theme';

const container = {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  minWidth: 0,
  border: `1px solid ${vars.border.subtle}`,
  borderRadius: vars.radius.md,
  overflow: 'hidden',
} as const;

export const paneStyles = {
  surface: style({ ...container, background: vars.bg.surface }, 'pane'),

  raised: style({ ...container, background: vars.bg.raised }, 'pane-raised'),

  // Height, padding and gap differ by what the bar holds, so each bar has its kind.
  head: recipe({
    base: {
      display: 'flex',
      alignItems: 'center',
      flex: 'none',
      borderBottom: `1px solid ${vars.border.subtle}`,
    },
    variants: {
      kind: {
        labPanel: {
          minHeight: '2.5625rem',
          padding: `${vars.space[1]} ${vars.space[3.5]} ${vars.space[1]} ${vars.space[2]}`,
        },
        schemaTree: {
          // Too narrow for the switch and the buttons on one line, the buttons go under it.
          flexWrap: 'wrap',
          justifyContent: 'flex-end',
          gap: vars.space[1.5],
          minHeight: '2.5625rem',
          padding: `${vars.space[1]} ${vars.space[2.5]} ${vars.space[1]} ${vars.space[2]}`,
        },
        schemaBrowser: { minHeight: '2.4375rem', padding: `${vars.space[2.5]} ${vars.space[3.5]}` },
        documentControls: {
          flexWrap: 'wrap',
          gap: vars.space[1.5],
          minHeight: '2.8125rem',
          padding: `${vars.space[2]} ${vars.space[2.5]}`,
        },
        operationType: {
          gap: vars.space[3],
          padding: `${vars.space[2]} ${vars.space[3.5]}`,
        },
        responseJson: {
          gap: vars.space[3.5],
          minHeight: '2.25rem',
          padding: `0 ${vars.space[3.5]}`,
        },
        response: {
          gap: vars.space[3.5],
          minHeight: '2.5625rem',
          padding: `0 ${vars.space[3.5]}`,
        },
        queryPlan: {
          gap: vars.space[2.5],
          padding: `${vars.space[1.5]} ${vars.space[3.5]} ${vars.space[1.5]} ${vars.space[2]}`,
        },
      },
    },
  }),

  note: style(
    {
      ...typography.bodyDense,
      flex: 'none',
      padding: `${vars.space[2.5]} ${vars.space[3.5]}`,
      borderBottom: `1px solid ${vars.border.subtle}`,
      color: vars.text.secondary,
    },
    'pane-note',
  ),

  message: style(
    {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[1.5],
      padding: `${vars.space[5]} ${vars.space[3.5]} ${vars.space[3.5]}`,
    },
    'pane-message',
  ),

  messageTitle: style({ ...typography.bodyStrong, color: vars.text.primary }, 'pane-message-title'),

  messageBody: style(
    { ...typography.bodyDense, maxWidth: '30rem', color: vars.text.secondary },
    'pane-message-body',
  ),

  messageDetail: style(
    { ...typography.codeSmall, color: vars.text.tertiary, overflowWrap: 'anywhere' },
    'pane-message-detail',
  ),
};

export type PaneHeadKind = NonNullable<NonNullable<RecipeVariants<typeof paneStyles.head>>['kind']>;
