import { style, vars } from '../../../theme';

export const runControlStyles = {
  container: style({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2],
  }),

  // Truncated rather than wrapped: this sits in a single-row toolbar, and the
  // full text stays available to screen readers and the title attribute.
  error: style({
    maxWidth: '3.75rem',
    overflow: 'hidden',
    whiteSpace: 'nowrap',
    textOverflow: 'ellipsis',
    color: vars.status.danger,
    fontSize: vars.type.help.size,
  }),
};
