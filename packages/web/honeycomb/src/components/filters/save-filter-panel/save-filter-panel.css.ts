import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column' } as const;

export const saveFilterPanelStyles = {
  // Figma draws both kinds 340px wide.
  panel: style([
    resetStyles.box,
    layered({
      ...column,
      gap: vars.space[3],
      width: '21.25rem',
      maxWidth: '100%',
      padding: vars.space[5],
    }),
  ]),

  body: styleVariants({ save: vars.space[3], update: vars.space[2] }, gap => [
    resetStyles.box,
    layered({ ...column, gap }),
  ]),

  title: style([
    resetStyles.box,
    layered({ ...typography.voiceHeading, color: vars.text.primary, overflowWrap: 'anywhere' }),
  ]),

  description: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.secondary }),
  ]),

  visibility: style([
    resetStyles.box,
    layered({ ...column, alignItems: 'start', gap: vars.space[1.5] }),
  ]),

  label: style([resetStyles.box, layered({ ...typography.label, color: vars.text.secondary })]),

  actions: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'end',
      gap: vars.space[2],
      paddingBlockStart: vars.space[2],
    }),
  ]),
};
