import { style, vars } from '../../../theme';

export const skeletonBarsStyles = {
  list: style({ display: 'flex', flexDirection: 'column' }, 'skeleton-bars'),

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
