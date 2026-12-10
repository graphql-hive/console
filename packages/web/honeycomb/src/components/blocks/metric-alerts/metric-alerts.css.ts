import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const severityBar = style([
  resetStyles.box,
  layered({ flex: 'none', width: vars.space[1], borderRadius: vars.radius['2xs'] }),
]);

const severityFill = {
  info: vars.status.info,
  warning: vars.status.warningFill,
  critical: vars.status.danger,
};

export const metricAlertsStyles = {
  state: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3] }),
  ]),

  legend: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: vars.space[4],
      rowGap: vars.space[1],
      minHeight: '1.75rem',
      margin: 0,
      padding: 0,
      listStyle: 'none',
    }),
  ]),

  legendItem: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[1.5],
      color: vars.text.secondary,
      ...typography.help,
    }),
  ]),

  swatch: style([
    resetStyles.box,
    layered({ width: '0.625rem', height: '0.125rem', flexShrink: 0 }),
  ]),

  list: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[2.5],
    }),
  ]),

  channel: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignSelf: 'stretch',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: vars.space[3],
      minHeight: '1.5rem',
      ...typography.bodyDense,
    }),
  ]),

  channelName: style([
    resetStyles.box,
    layered({ minWidth: 0, color: vars.text.secondary, overflowWrap: 'anywhere' }),
  ]),

  channelKind: style([resetStyles.box, layered({ color: vars.text.primary, textAlign: 'end' })]),

  stretch: style([resetStyles.box, layered({ alignSelf: 'stretch' })]),

  condition: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[4] }),
  ]),

  // The control hugs its segments under the label.
  hug: style([resetStyles.box, layered({ display: 'flex' })]),

  conditionRow: style([
    resetStyles.box,
    layered({
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      alignItems: 'start',
      gap: vars.space[4],
    }),
  ]),

  picker: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[4],
    }),
  ]),

  options: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignSelf: 'stretch',
      gap: vars.space[3],
      margin: 0,
      padding: 0,
      listStyle: 'none',
    }),
  ]),

  option: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      color: vars.text.primary,
      cursor: 'pointer',
      ...typography.bodyDense,
    }),
  ]),

  optionKind: style([resetStyles.box, layered({ color: vars.text.secondary, ...typography.help })]),

  pickerNote: style([
    resetStyles.box,
    layered({ margin: 0, color: vars.text.secondary, ...typography.help }),
  ]),

  message: style([resetStyles.box, layered({ display: 'flex', gap: vars.space[3] })]),

  severity: styleVariants(severityFill, fill => [severityBar, layered({ backgroundColor: fill })]),

  messageText: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[1],
      minWidth: 0,
    }),
  ]),

  messageStrong: style([resetStyles.box, layered({ ...typography.bodyDenseStrong })]),

  messageCode: style([resetStyles.box, layered({ ...typography.codeSmall })]),

  messageValue: style([resetStyles.box, layered({ margin: 0, minWidth: 0 })]),

  chat: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'flex-start',
      gap: vars.space[3],
      color: vars.text.primary,
      ...typography.bodyDense,
    }),
  ]),

  chatBody: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: '1 1 0',
      flexDirection: 'column',
      gap: vars.space[1.5],
      minWidth: 0,
    }),
  ]),

  chatSender: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[2] }),
  ]),

  chatTime: style([resetStyles.box, layered({ color: vars.text.tertiary, ...typography.help })]),

  teamsCard: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      border: `1px solid ${vars.border.default}`,
      borderRadius: vars.radius.md,
      backgroundColor: vars.bg.surface,
    }),
  ]),

  teamsBar: styleVariants(severityFill, fill => [
    resetStyles.box,
    layered({ flex: 'none', height: vars.space[1], backgroundColor: fill }),
  ]),

  teamsContent: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[3],
      padding: vars.space[4],
    }),
  ]),

  teamsFacts: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignSelf: 'stretch',
      gap: vars.space[1],
      margin: 0,
    }),
  ]),

  teamsFact: style([resetStyles.box, layered({ display: 'flex', gap: vars.space[3] })]),

  teamsFactLabel: style([
    resetStyles.box,
    layered({ flex: 'none', width: 72, ...typography.bodyDenseStrong }),
  ]),

  discordEmbed: style([
    resetStyles.box,
    layered({
      display: 'flex',
      overflow: 'hidden',
      borderRadius: vars.radius.sm,
      backgroundColor: vars.bg.inset,
    }),
  ]),

  discordBar: styleVariants(severityFill, fill => [
    resetStyles.box,
    layered({ flex: 'none', width: vars.space[1], backgroundColor: fill }),
  ]),

  discordContent: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: '1 1 0',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[2],
      minWidth: 0,
      padding: `${vars.space[3]} ${vars.space[4]}`,
    }),
  ]),

  discordTitle: style([
    resetStyles.box,
    layered({ color: vars.text.link, ...typography.bodyDenseStrong }),
  ]),

  discordFields: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2], margin: 0 }),
  ]),

  discordInline: style([resetStyles.box, layered({ display: 'flex', gap: vars.space[8] })]),

  discordField: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5] }),
  ]),

  discordValue: style([resetStyles.box, layered({ margin: 0, color: vars.text.secondary })]),

  messageNote: style([
    resetStyles.box,
    layered({ margin: 0, color: vars.text.secondary, ...typography.help }),
  ]),
};
