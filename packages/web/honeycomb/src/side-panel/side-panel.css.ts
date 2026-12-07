import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

export const sidePanelStyles = {
  // Figma draws the panel 360px wide.
  panel: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      width: '22.5rem',
      maxWidth: '100%',
      minHeight: 0,
      borderRadius: vars.radius.lg,
      background: vars.bg.surface,
      boxShadow: vars.shadow.card,
    }),
  ]),

  header: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[2],
      paddingBlock: vars.space[3],
      paddingInline: `${vars.space[4]} ${vars.space[3]}`,
      borderBlockEnd: `1px solid ${vars.border.subtle}`,
    }),
  ]),

  title: style([
    resetStyles.box,
    layered({
      ...typography.heading,
      flex: 1,
      minWidth: 0,
      color: vars.text.primary,
      overflowWrap: 'anywhere',
    }),
  ]),

  body: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      flexDirection: 'column',
      gap: vars.space[3],
      minHeight: 0,
      padding: vars.space[4],
      overflowY: 'auto',
    }),
  ]),
};
