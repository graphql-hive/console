import { style, vars } from '../../../theme';

export const pillClass = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[1],
  height: '22px',
  paddingInline: vars.space[2],
  color: vars.text.secondary,
  backgroundColor: vars.fill.neutral,
  borderRadius: vars.radius.sm,
  fontFamily: vars.font.sans,
  fontSize: vars.type.tag.size,
  lineHeight: vars.type.tag.lineHeight,
  whiteSpace: 'nowrap',
});
