import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import * as reset from '../styles/reset.css';

const base = style([
  reset.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2.5],
    paddingBlock: vars.space[3],
    paddingInline: vars.space[3.5],
    borderRadius: vars.radius.md,
    color: vars.text.primary,
  }),
]);

const tones = {
  info: [vars.status.infoBg, vars.status.infoEdge, vars.status.info],
  warning: [vars.status.warningBg, vars.status.warningEdge, vars.status.warningFill],
  danger: [vars.status.dangerBg, vars.status.dangerEdge, vars.status.danger],
  success: [vars.status.successBg, vars.status.successEdge, vars.status.success],
} as const;

export const banner = styleVariants(tones, ([background, edge]) => [
  base,
  layered({ background, boxShadow: `inset 0 0 0 1px ${edge}` }),
]);

const dotBase = style([
  reset.box,
  layered({
    flex: 'none',
    width: '0.4375rem',
    height: '0.4375rem',
    borderRadius: vars.radius.full,
  }),
]);

export const dot = styleVariants(tones, ([, , background]) => [dotBase, layered({ background })]);

export const message = style([reset.box, layered({ ...typography.voiceBodyDense, flex: 1 })]);

export const lead = style([reset.box, layered(typography.voiceBodyDenseStrong)]);
