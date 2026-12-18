import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { steadyTransition, transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style, styleVariants } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

const columns = 'var(--hc-table-columns)';

// Its own stacking context, so raised cells and the sticky head never sit over a menu or a popover.
const root = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', minWidth: 0, isolation: 'isolate' }),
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
    position: 'relative',
    selectors: {
      '&:hover': { background: vars.bg.hover },
      '&[data-selected]': { background: vars.bg.selected },
    },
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

// What an open row shows under itself, ruled off from the next row.
const detail = styleVariants({ compact: vars.space[2], comfortable: vars.space[3] }, inline => [
  resetStyles.box,
  layered({
    paddingBlock: `${vars.space[3]} ${vars.space[4]}`,
    paddingInline: inline,
    boxShadow: `inset 0 -1px 0 ${vars.border.subtle}`,
  }),
]);

const cellBase = style([
  resetStyles.box,
  layered({ display: 'flex', alignItems: 'center', minWidth: 0 }),
]);

// A body row is at least one 20px line tall, whatever its cells hold.
const bodyCell = style(
  layered({
    minHeight: vars.space[5],
    selectors: {
      // A quiet row dims every cell but a custom one, which holds the label that says why.
      '[data-quiet] > &:not([data-custom])': { opacity: 0.5 },
    },
  }),
);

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

// A column of row menus is one button wide: its heading is there only for assistive technology.
const headerHidden = style([
  resetStyles.box,
  layered({
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  }),
]);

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

const operation = style([
  resetStyles.box,
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[1.5], minWidth: 0 }),
]);

const hash = style([
  resetStyles.box,
  layered({ ...typography.codeSmall, flex: 'none', color: vars.text.tertiary }),
]);

const signature = style([
  resetStyles.box,
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[1], minWidth: 0 }),
]);

const signatureType = style([
  resetStyles.box,
  layered({ ...typography.codeSmall, flex: 'none', color: vars.syntax.type }),
]);

const fullWidth = style(layered({ width: '100%' }));

const labels = style([
  resetStyles.box,
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[1], minWidth: 0 }),
]);

const more = style([
  resetStyles.box,
  layered({ ...typography.codeSmall, flex: 'none', color: vars.text.primary }),
]);

// The whole row is the link's click target; the link itself stays where its text is.
const rowLink = style([
  resetStyles.box,
  layered({
    display: 'flex',
    minWidth: 0,
    outline: 0,
    selectors: {
      '&::after': { content: '', position: 'absolute', inset: 0 },
      '&:focus-visible::after': {
        outline: `2px solid ${vars.focus.ring}`,
        outlineOffset: '-2px',
      },
    },
  }),
]);

const rowButton = style(
  layered({
    padding: 0,
    border: 0,
    background: 'none',
    color: 'inherit',
    font: 'inherit',
    textAlign: 'start',
    cursor: 'pointer',
  }),
);

// Above the row's link, so a box or a button in the row takes its own clicks.
const raised = style(layered({ position: 'relative', zIndex: 1 }));

const actions = style([
  resetStyles.box,
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[1] }),
]);

const skeleton = styleVariants({ short: '30%', medium: '55%', long: '80%' }, width =>
  layered({ display: 'block', width, height: '0.625rem' }),
);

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
      ...ruled(vars.space[6], vars.border.subtle),
      paddingBlockStart: vars.space[6],
      paddingInline: vars.space[2],
    }),
  ],
});

const footerBase = style([resetStyles.box, layered({ display: 'flex', alignItems: 'center' })]);

const footer = styleVariants({
  compact: [
    footerBase,
    layered({ gap: vars.space[3], paddingBlock: vars.space[2.5], paddingInline: vars.space[2] }),
  ],
  // As Figma draws it: a comfortable table keeps the compact footer.
  comfortable: [
    footerBase,
    layered({ gap: vars.space[3], paddingBlock: vars.space[2.5], paddingInline: vars.space[2] }),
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

// A row that folds away: the track closes, and the row is cut off as it goes.
const fold = style([
  resetStyles.box,
  layered({
    ...steadyTransition('grid-template-rows'),
    display: 'grid',
    gridTemplateRows: '1fr',
    selectors: { '&[data-folded]': { gridTemplateRows: '0fr' } },
  }),
]);

const foldInner = style([resetStyles.box, layered({ minHeight: 0, overflow: 'hidden' })]);

export const tableStyles = {
  fold,
  foldInner,
  root,
  stickyHead,
  headerRow,
  row,
  detail,
  cell,
  bodyCell,
  header,
  headerLabel,
  headerHidden,
  text,
  operation,
  hash,
  signature,
  signatureType,
  fullWidth,
  labels,
  more,
  rowLink,
  rowButton,
  raised,
  actions,
  skeleton,
  emptyRow,
  footer,
  footerText,
  virtualBody,
  virtualRow,
};
