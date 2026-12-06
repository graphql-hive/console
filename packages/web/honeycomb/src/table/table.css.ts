import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { focusRing } from '../styles/focus';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import { truncate } from '../styles/truncate';
import { resetStyles } from '../styles/reset.css';

const columns = 'var(--hc-table-columns)';

const root = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', minWidth: 0 }),
]);

const scroller = style([
  resetStyles.box,
  layered({ ...focusRing, overflowY: 'auto', selectors: { ...focusRing.selectors } }),
]);

const stickyHead = style([
  resetStyles.box,
  layered({ position: 'sticky', insetBlockStart: 0, zIndex: 1, background: vars.bg.canvas }),
]);

const grid = { display: 'grid', gridTemplateColumns: columns, alignItems: 'center' } as const;

// Each rule sits under the padding, as Figma's stroke does.
const ruled = (space: string, color: string) =>
  ({
    paddingBlockEnd: `calc(${space} + 1px)`,
    boxShadow: `inset 0 -1px 0 ${color}`,
  }) as const;

const headerRow = styleVariants({
  compact: [
    resetStyles.box,
    layered({
      ...grid,
      ...ruled(vars.space[2], vars.border.default),
      columnGap: vars.space[3],
      paddingInline: vars.space[2],
    }),
  ],
  comfortable: [
    resetStyles.box,
    layered({
      ...grid,
      ...ruled(vars.space[2], vars.border.default),
      columnGap: vars.space[4],
      paddingBlockStart: vars.space[2],
      paddingInline: vars.space[3],
    }),
  ],
});

const rowBase = style([
  resetStyles.box,
  layered({
    ...grid,
    ...transition('background-color'),
    selectors: { '&:hover': { background: vars.bg.hover } },
  }),
]);

const row = styleVariants({
  compact: [
    rowBase,
    layered({
      ...ruled(vars.space[2.5], vars.border.subtle),
      columnGap: vars.space[3],
      paddingBlockStart: vars.space[2.5],
      paddingInline: vars.space[2],
    }),
  ],
  comfortable: [
    rowBase,
    layered({
      ...ruled(vars.space[3], vars.border.subtle),
      columnGap: vars.space[4],
      paddingBlockStart: vars.space[3],
      paddingInline: vars.space[3],
    }),
  ],
});

const cellBase = style([
  resetStyles.box,
  layered({ display: 'flex', alignItems: 'center', minWidth: 0 }),
]);

// A body row is at least one 20px line tall, whatever its cells hold.
const bodyCell = style(layered({ minHeight: vars.space[5] }));

const cell = styleVariants({
  start: [cellBase, layered({ justifyContent: 'flex-start', textAlign: 'start' })],
  end: [cellBase, layered({ justifyContent: 'flex-end', textAlign: 'end' })],
});

const header = recipe({
  base: [
    resetStyles.box,
    layered({
      display: 'inline-flex',
      alignItems: 'center',
      gap: vars.space[1],
      minWidth: 0,
      color: vars.text.tertiary,
      textTransform: 'uppercase',
    }),
  ],
  variants: {
    density: {
      compact: layered(typography.codeSmall),
      comfortable: layered(typography.overline),
    },
    sorted: { true: layered({ color: vars.text.primary }), false: {} },
    button: {
      true: layered({
        ...focusRing,
        borderRadius: vars.radius.sm,
        cursor: 'pointer',
        ...transition('color'),
        selectors: { ...focusRing.selectors, '&:hover': { color: vars.text.primary } },
      }),
      false: {},
    },
  },
  defaultVariants: { sorted: false, button: false },
});

const headerLabel = style([resetStyles.box, layered(truncate)]);

const text = recipe({
  base: [resetStyles.box, layered({ ...truncate, minWidth: 0 })],
  variants: {
    font: { code: {}, interface: {} },
    density: { compact: {}, comfortable: {} },
    tone: {
      primary: layered({ color: vars.text.primary }),
      secondary: layered({ color: vars.text.secondary }),
      tertiary: layered({ color: vars.text.tertiary }),
      danger: layered({ color: vars.status.danger }),
    },
  },
  compoundVariants: [
    { variants: { font: 'code', density: 'compact' }, style: layered(typography.codeSmall) },
    { variants: { font: 'code', density: 'comfortable' }, style: layered(typography.code) },
    { variants: { font: 'interface', density: 'compact' }, style: layered(typography.bodyDense) },
    { variants: { font: 'interface', density: 'comfortable' }, style: layered(typography.body) },
  ],
});

const emptyRow = styleVariants({
  compact: [
    resetStyles.box,
    layered({
      ...ruled(vars.space[6], vars.border.subtle),
      paddingBlockStart: vars.space[6],
      paddingInline: vars.space[2],
    }),
  ],
  comfortable: [
    resetStyles.box,
    layered({
      ...ruled(vars.space[8], vars.border.subtle),
      paddingBlockStart: vars.space[8],
      paddingInline: vars.space[3],
    }),
  ],
});

const footerBase = style([resetStyles.box, layered({ display: 'flex', alignItems: 'center' })]);

const footer = styleVariants({
  compact: [
    footerBase,
    layered({ gap: vars.space[3], paddingBlock: vars.space[2.5], paddingInline: vars.space[2] }),
  ],
  comfortable: [
    footerBase,
    layered({ gap: vars.space[4], paddingBlock: vars.space[3], paddingInline: vars.space[3] }),
  ],
});

const footerText = style([
  resetStyles.box,
  layered({ ...typography.bodyDense, flex: 1, minWidth: 0, color: vars.text.secondary }),
]);

const virtualBody = style([resetStyles.box, layered({ position: 'relative' })]);

const virtualRow = style([
  resetStyles.box,
  layered({ position: 'absolute', insetBlockStart: 0, insetInline: 0 }),
]);

export const tableStyles = {
  root,
  scroller,
  stickyHead,
  headerRow,
  row,
  cell,
  bodyCell,
  header,
  headerLabel,
  text,
  emptyRow,
  footer,
  footerText,
  virtualBody,
  virtualRow,
};
