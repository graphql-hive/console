import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { globalStyle } from '@vanilla-extract/css';
import { style, typography, vars } from '../../../theme';

export const headersEditorStyles = {
  container: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[4],
    minWidth: 320,
  }),

  group: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[2],
  }),

  header: style({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: vars.space[2],
  }),

  title: style({
    ...typography.label,
    color: vars.text.secondary,
  }),

  field: style({ flex: 1, minWidth: 0 }),

  off: style({ opacity: 0.55 }),

  addButton: style({ alignSelf: 'flex-start' }),

  providedText: style({
    ...typography.code,
    flex: 1,
    minWidth: 0,
    ...truncate,
    color: vars.text.primary,
  }),

  providedOff: style({ color: vars.text.tertiary }),

  replaced: style({ color: vars.text.tertiary, textDecoration: 'line-through' }),

  /** Around one of the person's own inputs while a header above has its name. */
  replacedField: style({}),
};

globalStyle(`${headersEditorStyles.replacedField} input`, {
  color: vars.text.tertiary,
  textDecoration: 'line-through',
});
