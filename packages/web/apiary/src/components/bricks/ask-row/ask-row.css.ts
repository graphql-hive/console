import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style, typography, vars } from '../../../theme';

export const askRowStyles = {
  row: style(
    {
      display: 'flex',
      // A long question with several answers takes a second line.
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: vars.space[1],
      minHeight: '1.75rem',
      paddingInlineStart: vars.space[2],
      borderRadius: vars.radius.sm,
      background: vars.fill.neutral,
    },
    'ask-row',
  ),

  question: style(
    {
      ...typography.bodyDense,
      ...truncate,
      flex: '1 1 6rem',
      minWidth: 0,
      color: vars.text.primary,
    },
    'ask-row-question',
  ),
};
