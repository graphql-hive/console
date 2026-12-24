import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { edge } from '../../../styles/edge';
import { layered } from '../../../styles/layered';
import { truncate } from '../../../styles/truncate';
import { dotStyles } from '../../../styles/dot.css';
import { resetStyles } from '../../../styles/reset.css';

const tones = {
  neutral: { fill: vars.fill.neutral, line: vars.border.default, text: vars.text.secondary },
  warning: { fill: vars.status.warningBg, line: vars.status.warningEdge, text: vars.text.primary },
  danger: { fill: vars.status.dangerBg, line: vars.status.dangerEdge, text: vars.text.primary },
  success: { fill: vars.status.successBg, line: vars.status.successEdge, text: vars.text.primary },
  info: { fill: vars.status.infoBg, line: vars.status.infoEdge, text: vars.text.primary },
} as const;

type Tone = keyof typeof tones;
const names = Object.keys(tones) as Tone[];

// The left half of a pair has no edge on its right: the right half's edge is the seam.
const openEdge = (color: string) =>
  `inset 1px 0 0 ${color}, inset 0 1px 0 ${color}, inset 0 -1px 0 ${color}`;

const label = recipe({
  base: [
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      display: 'inline-flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[1],
      minWidth: 0,
      minHeight: vars.space[5],
      paddingInline: vars.space[1.5],
      borderRadius: vars.radius.xs,
    }),
  ],
  variants: {
    tone: Object.fromEntries(
      names.map(name => [name, layered({ background: tones[name].fill, color: tones[name].text })]),
    ) as Record<Tone, ReturnType<typeof layered>>,
    join: {
      none: {},
      left: layered({ borderStartEndRadius: 0, borderEndEndRadius: 0 }),
      right: layered({ borderStartStartRadius: 0, borderEndStartRadius: 0 }),
    },
  },
  compoundVariants: names.flatMap(name => [
    {
      variants: { tone: name, join: 'none' as const },
      style: layered({ boxShadow: edge(tones[name].line) }),
    },
    {
      variants: { tone: name, join: 'right' as const },
      style: layered({ boxShadow: edge(tones[name].line) }),
    },
    {
      variants: { tone: name, join: 'left' as const },
      style: layered({ boxShadow: openEdge(tones[name].line) }),
    },
  ]),
});

const dot = styleVariants(
  {
    neutral: vars.text.tertiary,
    warning: vars.status.warning,
    danger: vars.status.danger,
    success: vars.status.success,
    info: vars.status.info,
  },
  background => [dotStyles.dot, layered({ background })],
);

const text = style([resetStyles.box, layered({ whiteSpace: 'nowrap' })]);

const truncated = style([resetStyles.box, layered({ ...truncate, maxWidth: '7rem' })]);

const pair = style([
  resetStyles.box,
  layered({ display: 'inline-flex', flex: 'none', minWidth: 0 }),
]);

export const codeLabelStyles = { label, dot, text, truncated, pair };
