import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

const steps = style([resetStyles.box, layered({ display: 'flex', gap: vars.space[2] })]);

const step = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flex: '1 1 0',
    flexDirection: 'column',
    gap: vars.space[1.5],
    minWidth: 0,
  }),
]);

const bar = style([
  resetStyles.box,
  layered({
    ...transition('background-color'),
    height: '3px',
    borderRadius: vars.radius.full,
    background: vars.text.primary,
    selectors: {
      [`${step}[data-state="upcoming"] &`]: { background: vars.border.default },
    },
  }),
]);

const label = style([
  resetStyles.box,
  layered({
    ...typography.label,
    ...transition('color'),
    display: 'flex',
    gap: vars.space[1.5],
    color: vars.text.secondary,
    selectors: {
      [`${step}[data-state="current"] &`]: { color: vars.text.primary },
    },
  }),
]);

const name = style([resetStyles.box, layered(truncate)]);

export const stepsStyles = { steps, step, bar, label, name };
