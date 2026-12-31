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
  legend: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: vars.space[4],
      rowGap: vars.space[1],
      minHeight: '1.75rem',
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
    layered({ color: vars.text.secondary, overflowWrap: 'anywhere' }),
  ]),

  channelKind: style([resetStyles.box, layered({ color: vars.text.primary, textAlign: 'end' })]),

  stretch: style([resetStyles.box, layered({ alignSelf: 'stretch' })]),

  pickerNote: style([resetStyles.box, layered({ color: vars.text.secondary, ...typography.help })]),

  severity: styleVariants(severityFill, fill => [severityBar, layered({ backgroundColor: fill })]),

  messageStrong: style([resetStyles.box, layered({ ...typography.bodyDenseStrong })]),

  messageCode: style([resetStyles.box, layered({ ...typography.codeSmall })]),

  messageValue: resetStyles.box,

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
    }),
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
    }),
  ]),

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
      padding: `${vars.space[3]} ${vars.space[4]}`,
    }),
  ]),

  discordTitle: style([
    resetStyles.box,
    layered({ color: vars.text.link, ...typography.bodyDenseStrong }),
  ]),

  discordValue: style([resetStyles.box, layered({ color: vars.text.secondary })]),

  messageNote: style([
    resetStyles.box,
    layered({ color: vars.text.secondary, ...typography.help }),
  ]),
};
