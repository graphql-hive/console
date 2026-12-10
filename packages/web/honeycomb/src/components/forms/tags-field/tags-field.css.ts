import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const tagsFieldStyles = {
  root: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2], minWidth: 0 }),
  ]),
  anchor: style([resetStyles.box, layered({ position: 'relative' })]),
  // Under the input, over what follows it in the form.
  list: style([
    resetStyles.box,
    layered({
      position: 'absolute',
      insetBlockStart: `calc(100% + ${vars.space[1]})`,
      insetInlineStart: 0,
      zIndex: 1,
      width: '18.5rem',
      maxWidth: '100%',
      maxHeight: '13.5rem',
      overflowY: 'auto',
      listStyle: 'none',
    }),
  ]),
  option: style([
    resetStyles.box,
    layered({
      width: '100%',
      textAlign: 'start',
      cursor: 'pointer',
      selectors: {
        '&:hover, &[data-highlighted]': { background: vars.bg.hover },
      },
    }),
  ]),
  tags: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', gap: vars.space[1], listStyle: 'none' }),
  ]),
};
