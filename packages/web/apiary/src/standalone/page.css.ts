import { globalStyle } from '@vanilla-extract/css';
import { vars } from '../theme';
import { PAGE_ATTR } from './page-attr';

// For a page that is only Lab: the page fills the window, and Lab fills the page.
globalStyle(`html:has([${PAGE_ATTR}]), body:has([${PAGE_ATTR}]), [${PAGE_ATTR}]`, {
  height: '100%',
  margin: 0,
});

globalStyle(`body:has([${PAGE_ATTR}])`, { background: vars.bg.canvas });

globalStyle(`[${PAGE_ATTR}]`, { boxSizing: 'border-box', padding: vars.space[4] });
