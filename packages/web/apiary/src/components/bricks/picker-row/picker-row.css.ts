import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { globalStyle } from '@vanilla-extract/css';
import { style, typography, vars } from '../../../theme';

export const pickerRowStyles = {
  row: style(
    {
      appearance: 'none',
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      width: '100%',
      minHeight: '1.75rem',
      margin: 0,
      padding: `${vars.space[1.5]} ${vars.space[2]}`,
      border: 'none',
      borderRadius: vars.radius.sm,
      background: 'none',
      textAlign: 'start',
      cursor: 'pointer',
      selectors: {
        '&:hover': { background: vars.fill.neutral },
        '&[data-active]': { background: vars.bg.selected },
        '&:focus-visible': { outline: `2px solid ${vars.focus.ring}`, outlineOffset: -2 },
      },
    },
    'picker-row',
  ),

  name: style(
    {
      ...typography.codeSmall,
      ...truncate,
      minWidth: 0,
      flex: '0 1 auto',
      color: vars.text.primary,
    },
    'picker-row-name',
  ),

  detail: style(
    { ...typography.help, ...truncate, minWidth: 0, flex: '1 1 0', color: vars.text.tertiary },
    'picker-row-detail',
  ),

  end: style({ ...typography.help, flex: 'none', color: vars.text.tertiary }, 'picker-row-end'),

  // The row and a button beside it, drawn as one row.
  withAction: style(
    {
      display: 'flex',
      alignItems: 'center',
      minHeight: '1.75rem',
      borderRadius: vars.radius.sm,
      selectors: {
        '&:hover, &:focus-within': { background: vars.fill.neutral },
      },
    },
    'picker-row-with-action',
  ),

  action: style(
    {
      display: 'none',
      flex: 'none',
      paddingInline: vars.space[0.5],
      // Without hover the button could not be found, so it is always there.
      '@media': { '(hover: none)': { display: 'flex' } },
    },
    'picker-row-action',
  ),
};

const { withAction, action, row } = pickerRowStyles;
globalStyle(`${withAction}:is(:hover, :focus-within) ${action}`, { display: 'flex' });
// The wrapper carries the fill, so the button inside does not add a second one.
globalStyle(`${withAction} ${row}`, { minWidth: 0, flex: 1 });
globalStyle(`${withAction} ${row}:hover`, { background: 'none' });
