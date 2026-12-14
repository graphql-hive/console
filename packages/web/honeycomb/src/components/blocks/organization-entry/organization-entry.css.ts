import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { skeletonStyles } from '@graphql-hive/honeycomb-primitives/styles/skeleton.css';
import { style, styleVariants } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column' } as const;

const bar = (width: string, height: string, radius: string = vars.radius.xs) =>
  style([skeletonStyles.bar, layered({ width, maxWidth: '100%', height, borderRadius: radius })]);

const line = (height: string) =>
  style([resetStyles.box, layered({ ...column, justifyContent: 'center', height })]);

export const organizationEntryStyles = {
  block: style([
    resetStyles.box,
    layered({ ...column, alignItems: 'center', gap: vars.space[6], width: '100%' }),
  ]),
  card: style([resetStyles.box, layered({ alignSelf: 'stretch' })]),
  body: style([resetStyles.box, layered({ ...column, padding: vars.space[4] })]),

  note: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      maxWidth: '25rem',
      color: vars.text.tertiary,
      textAlign: 'center',
    }),
  ]),

  organization: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2.5],
      padding: `${vars.space[2.5]} ${vars.space[3]}`,
      borderRadius: vars.radius.md,
      background: vars.bg.inset,
    }),
  ]),
  organizationText: style([resetStyles.box, layered({ ...column, minWidth: 0 })]),
  organizationName: style([
    resetStyles.box,
    layered({ ...typography.bodyStrong, color: vars.text.primary }),
  ]),
  organizationDetail: style([
    resetStyles.box,
    layered({ ...typography.help, color: vars.text.secondary }),
  ]),

  skeleton: style([resetStyles.box, layered({ ...column, gap: vars.space[3] })]),
  skeletonTitle: line('1.375rem'),
  skeletonBody: style([
    resetStyles.box,
    layered({ ...column, justifyContent: 'center', gap: vars.space[2.5] }),
  ]),
  skeletonBodyHeight: styleVariants({ 2: '2.5rem', 3: '3.75rem' }, height => [layered({ height })]),
  skeletonOrganization: style([
    resetStyles.box,
    layered({
      ...column,
      justifyContent: 'center',
      height: '3.5rem',
      paddingInline: vars.space[0.5],
      borderRadius: vars.radius.md,
      background: vars.bg.inset,
    }),
  ]),
  skeletonActions: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'end',
      justifyContent: 'end',
      gap: vars.space[2],
      height: '2.625rem',
    }),
  ]),

  // Lengths are Figma's, so the bars keep the rhythm of the text they stand in for.
  titleBar: styleVariants({ invitation: '6.125rem', transfer: '12.6875rem' }, width => [
    bar(width, '0.875rem'),
  ]),
  bodyBar: styleVariants({ full: '100%', long: '25.5rem', short: '16.25rem' }, width => [
    bar(width, '0.625rem'),
  ]),
  declineBar: styleVariants({ invitation: '5.0625rem', transfer: '4.75rem' }, width => [
    bar(width, '2.125rem', vars.radius.md),
  ]),
  acceptBar: styleVariants({ invitation: '8.3125rem', transfer: '8.75rem' }, width => [
    bar(width, '2.125rem', vars.radius.md),
  ]),
};
