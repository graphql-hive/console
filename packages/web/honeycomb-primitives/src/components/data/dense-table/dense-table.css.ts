import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { truncate } from '../../../styles/truncate';
import { resetStyles } from '../../../styles/reset.css';

const grid = {
  display: 'grid',
  gridTemplateColumns: 'var(--hc-dense-table-columns)',
  columnGap: vars.space[3],
  paddingInline: vars.space[2],
} as const;

// Each rule sits under the padding, as Figma's stroke does.
const ruled = (space: string, color: string) =>
  ({
    paddingBlock: `${space} calc(${space} + 1px)`,
    boxShadow: `inset 0 -1px 0 ${color}`,
  }) as const;

const cell = style([resetStyles.box, layered({ ...typography.codeSmall, minWidth: 0 })]);

const value = style([cell, layered(truncate)]);

export const denseTableStyles = {
  table: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      minWidth: 0,
      paddingInline: vars.space[1.5],
    }),
  ]),

  group: style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column' })]),

  headerRow: style([
    resetStyles.box,
    layered({ ...grid, ...ruled('0.4375rem', vars.border.default), alignItems: 'start' }),
  ]),

  row: style([
    resetStyles.box,
    layered({
      ...grid,
      ...ruled('0.3125rem', vars.border.subtle),
      alignItems: 'center',
      minHeight: '1.9375rem',
    }),
  ]),

  // A windowed table counts on every row being this high.
  rowOneLine: style([
    resetStyles.box,
    layered({
      ...grid,
      ...ruled('0.3125rem', vars.border.subtle),
      alignItems: 'center',
      height: '1.9375rem',
    }),
  ]),

  textOneLine: style([value, layered({ color: vars.text.secondary })]),

  errorOneLine: style([value, layered({ color: vars.status.danger })]),

  header: style([cell, layered({ color: vars.text.tertiary })]),

  text: style([cell, layered({ color: vars.text.secondary, overflowWrap: 'anywhere' })]),

  error: style([cell, layered({ color: vars.status.danger, overflowWrap: 'anywhere' })]),

  value: styleVariants({
    string: [value, layered({ color: vars.syntax.string })],
    number: [value, layered({ color: vars.syntax.number })],
    keyword: [value, layered({ color: vars.syntax.keyword })],
  }),
};
