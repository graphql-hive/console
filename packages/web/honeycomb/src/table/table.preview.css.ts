import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const tablePreviewStyles = {
  // Figma's Table is 972px wide.
  frame: style({ width: '60.75rem', maxWidth: '100%' }),
  narrow: style({ width: '35rem', maxWidth: '100%' }),
  // Figma's Content / Operations view=field and view=affected.
  field: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[3],
    width: '29.625rem',
    maxWidth: '100%',
  }),
  affected: style({ width: '39.625rem', maxWidth: '100%' }),
  // What a preview puts under an open row.
  editor: style({ display: 'flex', flexDirection: 'column', gap: vars.space[3] }),
  editorActions: style({ display: 'flex', gap: vars.space[2] }),
  panel: style({ padding: vars.space[3] }),
  search: style({ width: '20rem', maxWidth: '100%', marginBlockEnd: vars.space[3] }),
};
