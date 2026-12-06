import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';

const area = style(layered({ fill: vars.accent.area, opacity: 0.28 }));

const heatCell = style(layered({ fill: vars.accent.area, opacity: 0.45 }));
const heatShade = style(layered({ fill: vars.accent.line }));
const heatActive = style(layered({ fill: 'none', stroke: vars.text.primary, strokeWidth: 1.5 }));

export const chartSpikeStyles = { area, heatCell, heatShade, heatActive };
