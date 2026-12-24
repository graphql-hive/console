import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { steadyTransition, transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

const text = (font: keyof typeof typography, color: string) =>
  style([resetStyles.box, layered({ ...typography[font], color })]);

export const historyStyles = {
  originKind: style([text('bodyDense', vars.text.secondary), layered({ flex: 'none' })]),
  note: text('bodyDense', vars.text.tertiary),
  check: text('voiceBodyDense', vars.text.secondary),
  fileChange: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      minHeight: vars.space[6],
    }),
  ]),
  coordinate: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      flex: 1,
      color: vars.text.primary,
      overflowWrap: 'anywhere',
    }),
  ]),
  pickerSearch: style([resetStyles.box, layered({ marginBlockEnd: vars.space[1.5] })]),
  pickerRow: style([
    resetStyles.box,
    layered({
      ...transition('background-color', 'box-shadow'),
      width: '100%',
      textAlign: 'start',
      cursor: 'pointer',
      selectors: {
        '&:hover': { background: vars.bg.hover },
        '&[aria-current]:hover': { background: vars.bg.selected },
        // The whole ring is set here: the row is also a menu row, which has no outline at rest.
        '&:focus-visible': { outline: `2px solid ${vars.focus.ring}`, outlineOffset: '-2px' },
      },
    }),
  ]),
  pickerName: style([resetStyles.box, layered({ ...truncate, display: 'block' })]),
  pickerCaret: style([
    resetStyles.box,
    layered({
      ...transition('transform'),
      display: 'flex',
      flex: 'none',
      color: vars.text.tertiary,
      selectors: {
        'button[aria-expanded="true"] > &': { transform: 'rotate(90deg)' },
      },
    }),
  ]),
  pickerEmpty: style([
    text('bodyDense', vars.text.tertiary),
    layered({ paddingBlock: vars.space[1.5], paddingInline: vars.space[2.5] }),
  ]),

  fold: style([
    resetStyles.box,
    layered({
      ...steadyTransition('grid-template-rows'),
      display: 'grid',
      gridTemplateRows: '1fr',
      selectors: {
        '&[data-folded]': { gridTemplateRows: '0fr' },
      },
    }),
  ]),
  // Clipped on the block axis only, so a row's focus ring keeps its sides.
  foldInner: style([resetStyles.box, layered({ minHeight: 0, overflowY: 'clip' })]),
};
