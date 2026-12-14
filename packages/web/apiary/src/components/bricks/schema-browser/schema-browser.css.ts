import { style, typography, vars } from '../../../theme';

const linkButton = {
  appearance: 'none',
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  color: vars.text.link,
  cursor: 'pointer',
  selectors: { '&:hover': { textDecoration: 'underline' } },
} as const;

export const schemaBrowserStyles = {
  container: style(
    { display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0 },
    'schema-browser',
  ),

  breadcrumb: style(
    {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: vars.space[1.5],
      flex: 'none',
      minHeight: '2.4375rem',
      padding: `${vars.space[2.5]} ${vars.space[3.5]}`,
      borderBottom: `1px solid ${vars.border.subtle}`,
      color: vars.text.tertiary,
    },
    'schema-browser-breadcrumb',
  ),

  crumb: style({ ...typography.codeSmall, ...linkButton }, 'schema-browser-crumb'),

  crumbVia: style(
    { ...typography.codeSmall, color: vars.text.secondary },
    'schema-browser-crumb-via',
  ),

  crumbCurrent: style(
    { ...typography.codeSmall, color: vars.text.primary },
    'schema-browser-crumb-current',
  ),

  body: style({ flex: '1 1 0', minHeight: 0, overflow: 'auto' }, 'schema-browser-body'),

  about: style(
    {
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[1.5],
      padding: `${vars.space[4]} ${vars.space[3.5]} ${vars.space[3.5]}`,
      borderBottom: `1px solid ${vars.border.subtle}`,
    },
    'schema-browser-about',
  ),

  aboutHead: style(
    { display: 'flex', alignItems: 'baseline', gap: vars.space[2] },
    'schema-browser-about-head',
  ),

  aboutName: style(
    { ...typography.heading, color: vars.text.primary, overflowWrap: 'anywhere' },
    'schema-browser-about-name',
  ),

  help: style({ ...typography.help, color: vars.text.tertiary }, 'schema-browser-help'),

  aboutDescription: style(
    { ...typography.body, color: vars.text.secondary },
    'schema-browser-about-description',
  ),

  section: style(
    { padding: `${vars.space[3.5]} ${vars.space[3.5]} ${vars.space[1.5]}` },
    'schema-browser-section',
  ),

  row: style(
    {
      display: 'flex',
      alignItems: 'flex-start',
      gap: vars.space[2.5],
      padding: `0.5625rem ${vars.space[3.5]}`,
      borderBottom: `1px solid ${vars.border.subtle}`,
    },
    'schema-browser-row',
  ),

  rowCheck: style({ flex: 'none', paddingTop: '0.1875rem' }, 'schema-browser-row-check'),

  rowText: style(
    { display: 'flex', flexDirection: 'column', gap: vars.space[0.5], flex: '1 1 0', minWidth: 0 },
    'schema-browser-row-text',
  ),

  rowHead: style(
    { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: vars.space[2] },
    'schema-browser-row-head',
  ),

  rowNote: style(
    {
      ...typography.help,
      color: vars.text.tertiary,
      marginInlineStart: 'auto',
      whiteSpace: 'nowrap',
    },
    'schema-browser-row-note',
  ),

  rowName: style(
    { ...typography.code, color: vars.text.primary, overflowWrap: 'anywhere' },
    'schema-browser-row-name',
  ),

  rowNameButton: style(
    {
      ...typography.code,
      ...linkButton,
      color: vars.text.primary,
      textAlign: 'left',
      overflowWrap: 'anywhere',
    },
    'schema-browser-row-name-button',
  ),

  // The name and the type together open the field, so the whole of what reads as its title is the target.
  rowOpen: style(
    {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'baseline',
      columnGap: vars.space[2],
      appearance: 'none',
      margin: 0,
      padding: 0,
      border: 'none',
      borderRadius: vars.radius.xs,
      background: 'none',
      textAlign: 'left',
      cursor: 'pointer',
      selectors: {
        '&:focus-visible': { outline: `2px solid ${vars.focus.ring}`, outlineOffset: 2 },
      },
    },
    'schema-browser-row-open',
  ),

  rowType: style(
    {
      ...typography.codeSmall,
      color: vars.text.link,
      selectors: { 'button:hover > &': { textDecoration: 'underline' } },
    },
    'schema-browser-row-type',
  ),

  aboutVia: style(
    { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: vars.space[2] },
    'schema-browser-about-via',
  ),

  aboutReturns: style(
    { ...typography.codeSmall, color: vars.text.tertiary },
    'schema-browser-about-returns',
  ),

  rowDescription: style(
    { ...typography.bodyDense, color: vars.text.secondary },
    'schema-browser-row-description',
  ),

  message: style(
    {
      ...typography.bodyDense,
      padding: `${vars.space[5]} ${vars.space[3.5]}`,
      color: vars.text.secondary,
    },
    'schema-browser-message',
  ),
};
