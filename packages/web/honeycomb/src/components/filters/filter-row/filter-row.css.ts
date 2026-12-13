import { vars } from '@graphql-hive/design-tokens';
import {
  filterChipOpen,
  filterChipOpenRing,
  filterChipSurface,
} from '@graphql-hive/honeycomb-primitives/components/primitives/filter-chip/filter-chip.css';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const filterRowStyles = {
  row: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: vars.space[2],
      minWidth: 0,
    }),
  ]),

  /** The Filter button: raised like the chips it produces, and never pressed in. */
  button: style([
    resetStyles.box,
    layered({
      ...filterChipSurface,
      ...focusRing,
      ...transition('box-shadow'),
      flex: 'none',
      gap: vars.space[1.5],
      paddingInline: vars.space[2.5],
      cursor: 'pointer',
      userSelect: 'none',
      selectors: {
        ...focusRing.selectors,
        '&:hover': { boxShadow: `${edge(vars.border.strong)}, ${vars.shadow.lift}` },
        [`&:is(${filterChipOpen})`]: { boxShadow: `${filterChipOpenRing}, ${vars.shadow.lift}` },
      },
    }),
  ]),
};
