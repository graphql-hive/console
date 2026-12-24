import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style, typography, vars } from '../../../theme';

export const sdlViewerStyles = {
  footer: style({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: vars.space[4],
    minHeight: '2.5rem',
    paddingInline: vars.space[3.5],
    borderTop: `1px solid ${vars.border.subtle}`,
    ...typography.bodyDense,
    color: vars.text.tertiary,
  }),

  status: style({
    minWidth: 0,
    ...truncate,
  }),
};
