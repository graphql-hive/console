import { style, typography, vars } from '../../../../theme';

export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  padding: vars.space[4],
  color: vars.text.secondary,
  ...typography.label,
  fontWeight: 400,
});

export const header = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
});

export const intro = style({
  maxWidth: '54ch',
  lineHeight: 1.5,
  color: vars.text.tertiary,
});

export const progressTrack = style({
  height: '0.25rem',
  width: '100%',
  backgroundColor: vars.bg.track,
  borderRadius: vars.radius.full,
  overflow: 'hidden',
});

export const progressFill = style({
  height: '100%',
  backgroundColor: vars.accent.line,
  transition: `width .15s ${vars.motion.ease.authentic}`,
});

export const tableWrap = style({
  overflowX: 'auto',
});

export const table = style({
  width: '100%',
  borderCollapse: 'collapse',
  fontVariantNumeric: 'tabular-nums',
});

export const th = style({
  padding: `${vars.space[1]} ${vars.space[2]}`,
  textAlign: 'left',
  fontWeight: 600,
  color: vars.text.tertiary,
  borderBottom: `1px solid ${vars.border.default}`,
  whiteSpace: 'nowrap',
});

export const td = style({
  padding: `${vars.space[1]} ${vars.space[2]}`,
  borderBottom: `1px solid ${vars.border.subtle}`,
  whiteSpace: 'nowrap',
});

export const num = style({
  fontFamily: vars.font.mono,
  textAlign: 'right',
});

export const groupCell = style({
  fontWeight: 600,
  color: vars.text.secondary,
});

export const variantCell = style({
  color: vars.text.tertiary,
});

export const budget = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[1],
  ...typography.overline,
  color: vars.text.tertiary,
});

const dotBase = style({
  width: '0.5rem',
  height: '0.5rem',
  borderRadius: '50%',
  flexShrink: 0,
});

export const dotOk = style([dotBase, { backgroundColor: vars.status.success }]);
export const dotJank = style([dotBase, { backgroundColor: vars.status.warning }]);
export const dotBlock = style([dotBase, { backgroundColor: vars.status.danger }]);
export const dotOnce = style([dotBase, { backgroundColor: vars.border.strong }]);
