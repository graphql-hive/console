import { style, vars } from '../../../theme';

const list = { display: 'flex', flexDirection: 'column' } as const;

export const skeletonBarsStyles = {
  // The gap and padding of the pane each look stands in for.
  list: {
    code: style(
      {
        ...list,
        gap: '1.125rem',
        padding: `${vars.space[3.5]} ${vars.space[3.5]} ${vars.space[3.5]} 3rem`,
      },
      'skeleton-bars-code-list',
    ),
    result: style(
      { ...list, gap: vars.space[3.5], padding: `1.125rem ${vars.space[3.5]} ${vars.space[3.5]}` },
      'skeleton-bars-result-list',
    ),
  },

  // Editor lines.
  code: style(
    { height: '0.5rem', maxWidth: '100%', borderRadius: vars.radius.xs, background: vars.bg.track },
    'skeleton-bars-code',
  ),

  // Rows of a response.
  result: style(
    { height: '0.625rem', borderRadius: '0.25rem', background: vars.fill.neutral },
    'skeleton-bars-result',
  ),
};
