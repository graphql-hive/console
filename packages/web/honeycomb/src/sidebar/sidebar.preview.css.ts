import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

const rail = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[0.5],
  width: '13rem',
});

const pages = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[0.5],
  width: '10rem',
});

const pair = style({ display: 'flex', alignItems: 'flex-start', gap: vars.space[8] });

const frame = style({ height: '100vh', maxHeight: '50.75rem' });

const collapsedRail = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[0.5],
  width: '2.25rem',
});

export const sidebarPreviewStyles = { rail, pages, pair, frame, collapsedRail };
