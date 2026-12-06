import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { dotStyles } from '../styles/dot.css';
import { edge } from '../styles/edge';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

const base = style([
  resetStyles.box,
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

const banner = styleVariants(tones, ([background, edgeColor]) => [
  base,
  layered({ background, boxShadow: edge(edgeColor) }),
]);

const dot = styleVariants(tones, ([, , background]) => [dotStyles.dot, layered({ background })]);

const message = style([resetStyles.box, layered({ ...typography.voiceBodyDense, flex: 1 })]);

const lead = style([resetStyles.box, layered(typography.voiceBodyDenseStrong)]);

export const bannerStyles = { banner, dot, message, lead };
