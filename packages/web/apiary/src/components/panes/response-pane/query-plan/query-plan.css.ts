import { style, typography, vars } from '../../../../theme';

const frame = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[2],
  padding: vars.space[2.5],
  border: `1px dashed ${vars.border.strong}`,
  borderRadius: vars.radius.lg,
} as const;

export const queryPlanStyles = {
  container: style(
    { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 },
    'query-plan',
  ),

  bar: style(
    {
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[2.5],
      padding: `${vars.space[1.5]} ${vars.space[3.5]} ${vars.space[1.5]} ${vars.space[2]}`,
      borderBlockEnd: `1px solid ${vars.border.subtle}`,
    },
    'query-plan-bar',
  ),

  find: style({ flex: '0 1 14rem', minWidth: 0 }, 'query-plan-find'),

  count: style(
    {
      ...typography.bodyDense,
      flex: 'none',
      marginInlineStart: 'auto',
      color: vars.text.secondary,
    },
    'query-plan-count',
  ),

  stage: style({ position: 'relative', flex: '1 1 0', minHeight: 0 }, 'query-plan-stage'),

  canvas: style(
    {
      position: 'absolute',
      inset: 0,
      overflow: 'hidden',
      cursor: 'grab',
      touchAction: 'none',
      background: vars.bg.canvas,
      backgroundImage: `linear-gradient(${vars.border.subtle} 1px, transparent 1px), linear-gradient(90deg, ${vars.border.subtle} 1px, transparent 1px)`,
      backgroundSize: '3rem 3rem',
      selectors: { '&:active': { cursor: 'grabbing' } },
    },
    'query-plan-canvas',
  ),

  content: style(
    {
      position: 'absolute',
      top: 0,
      left: 0,
      display: 'flex',
      width: 'max-content',
      padding: vars.space[2],
      transformOrigin: '0 0',
    },
    'query-plan-content',
  ),

  sequence: style(
    { display: 'flex', flexDirection: 'column', alignItems: 'center' },
    'query-plan-sequence',
  ),

  arrow: style(
    {
      position: 'relative',
      flex: 'none',
      width: '1px',
      height: '2rem',
      background: vars.text.tertiary,
      selectors: {
        '&::after': {
          content: '""',
          position: 'absolute',
          bottom: 0,
          left: '-3px',
          borderInline: '3.5px solid transparent',
          borderBlockStart: `5px solid ${vars.text.tertiary}`,
        },
        '&[data-on-path]': { width: '2px', background: vars.accent.line },
        '&[data-on-path]::after': { left: '-2.5px', borderBlockStartColor: vars.accent.line },
      },
    },
    'query-plan-arrow',
  ),

  parallel: style(frame, 'query-plan-parallel'),

  parallelItems: style(
    { display: 'flex', alignItems: 'flex-start', gap: vars.space[4] },
    'query-plan-parallel-items',
  ),

  frame: style({ ...frame, alignItems: 'stretch' }, 'query-plan-frame'),

  frameHead: style(
    { display: 'flex', alignItems: 'center', alignSelf: 'stretch', gap: vars.space[2] },
    'query-plan-frame-head',
  ),

  overline: style({ ...typography.overline, color: vars.text.tertiary }, 'query-plan-overline'),

  overlineDetail: style(
    { ...typography.codeSmall, color: vars.text.secondary },
    'query-plan-overline-detail',
  ),

  section: style(
    { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: vars.space[1.5] },
    'query-plan-section',
  ),

  card: style(
    {
      appearance: 'none',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'stretch',
      gap: vars.space[0.5],
      width: '11rem',
      margin: 0,
      padding: `${vars.space[2]} ${vars.space[3]}`,
      border: '1px solid transparent',
      borderRadius: vars.radius.md,
      background: vars.bg.surface,
      boxShadow: vars.shadow.card,
      textAlign: 'left',
      cursor: 'pointer',
      selectors: {
        '&:focus-visible': { outline: `2px solid ${vars.focus.ring}`, outlineOffset: 2 },
        '&[data-found]': { background: vars.fill.accentSoft },
        '&[data-current]': { borderColor: vars.accent.line },
        '&[aria-pressed="true"]': {
          background: vars.fill.accentSoft,
          borderColor: vars.accent.softEdge,
        },
      },
    },
    'query-plan-card',
  ),

  cardHead: style(
    { display: 'flex', alignItems: 'center', gap: vars.space[2] },
    'query-plan-card-head',
  ),

  cardTitle: style(
    {
      ...typography.bodyDense,
      flex: '1 1 0',
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      color: vars.text.primary,
    },
    'query-plan-card-title',
  ),

  // Cut at the start, so the end of the path, where the result lands, stays in view.
  cardPath: style(
    {
      ...typography.codeSmall,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      direction: 'rtl',
      textAlign: 'left',
      color: vars.text.secondary,
    },
    'query-plan-card-path',
  ),

  controls: style(
    {
      position: 'absolute',
      insetInlineEnd: vars.space[3],
      insetBlockEnd: vars.space[3],
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[0.5],
      padding: vars.space[1],
      borderRadius: vars.radius.md,
      background: vars.bg.surface,
      boxShadow: vars.shadow.card,
    },
    'query-plan-controls',
  ),

  zoom: style(
    {
      ...typography.bodyDense,
      minWidth: '2.75rem',
      textAlign: 'center',
      fontVariantNumeric: 'tabular-nums',
      color: vars.text.primary,
    },
    'query-plan-zoom',
  ),

  divider: style(
    { width: '1px', height: '1rem', marginInline: vars.space[1], background: vars.border.default },
    'query-plan-divider',
  ),

  detail: style(
    {
      position: 'absolute',
      insetBlockStart: vars.space[3],
      insetInlineEnd: vars.space[3],
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[3],
      width: `min(22.75rem, calc(100% - 2 * ${vars.space[3]}))`,
      maxHeight: `calc(100% - 4.5rem)`,
      padding: vars.space[4],
      overflow: 'auto',
      borderRadius: vars.radius.lg,
      background: vars.bg.surface,
      boxShadow: vars.shadow.card,
    },
    'query-plan-detail',
  ),

  detailHead: style(
    { display: 'flex', alignItems: 'center', gap: vars.space[2] },
    'query-plan-detail-head',
  ),

  detailTitle: style(
    { ...typography.bodyStrong, color: vars.text.primary },
    'query-plan-detail-title',
  ),

  detailKind: style(
    { ...typography.bodyDense, flex: '1 1 0', color: vars.text.secondary },
    'query-plan-detail-kind',
  ),

  detailRow: style(
    {
      display: 'flex',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: vars.space[4],
    },
    'query-plan-detail-row',
  ),

  detailLabel: style(
    { ...typography.bodyDense, flex: 'none', color: vars.text.secondary },
    'query-plan-detail-label',
  ),

  detailValue: style(
    {
      ...typography.codeSmall,
      minWidth: 0,
      overflowWrap: 'anywhere',
      textAlign: 'end',
      color: vars.text.primary,
    },
    'query-plan-detail-value',
  ),

  detailCode: style(
    {
      flex: 'none',
      border: `1px solid ${vars.border.subtle}`,
      borderRadius: vars.radius.md,
      overflow: 'hidden',
    },
    'query-plan-detail-code',
  ),

  json: style({ flex: '1 1 0', minHeight: 0 }, 'query-plan-json'),
};
