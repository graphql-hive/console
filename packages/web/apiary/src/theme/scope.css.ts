import { typography, vars } from '@graphql-hive/design-tokens';
import { globalLayer, globalStyle, type GlobalStyleRule } from '@vanilla-extract/css';
import { SCOPE_ATTR } from './scope-attr';

// Honeycomb's reset layer, by name. Apiary's own styles are unlayered and so win over it, while
// honeycomb components a host renders inside an Apiary root (a hover card) keep their styles.
const reset = globalLayer({ parent: globalLayer('hc') }, 'reset');

const root = `[${SCOPE_ATTR}]`;
const inside = `:where(${root}, ${root} *)`;

const scoped = (selector: string, rule: GlobalStyleRule) =>
  globalStyle(
    selector
      .split(', ')
      .map(part => {
        const [element = '', pseudo] = part.split('::');
        return pseudo ? `${element}${inside}::${pseudo}` : `${element}${inside}`;
      })
      .join(', '),
    { '@layer': { [reset]: rule } },
  );

// Only the outermost root, so a nested one keeps what it inherits.
globalStyle(`:where(${root}:not(${root} *))`, {
  '@layer': {
    [reset]: {
      ...typography.body,
      color: vars.text.primary,
      WebkitFontSmoothing: 'antialiased',
      MozOsxFontSmoothing: 'grayscale',
      scrollbarWidth: 'thin',
      scrollbarColor: `${vars.border.strong} transparent`,
    },
  },
});

scoped('*, *::before, *::after', { boxSizing: 'border-box', margin: 0, padding: 0 });

scoped('button', {
  all: 'unset',
  boxSizing: 'border-box',
});

scoped('input, textarea, select', {
  fontFamily: 'inherit',
  fontSize: '100%',
  lineHeight: 1.15,
});

scoped('input[type="text"], input[type="email"], input[type="password"], textarea', {
  appearance: 'none',
});

scoped('*:focus-visible', {
  outline: `2px solid ${vars.focus.ring}`,
  outlineOffset: '2px',
});

scoped('*:focus:not(:focus-visible)', { outline: 'none' });

scoped('code, kbd, samp, pre', { fontFamily: vars.font.mono, fontSize: '1em' });

scoped('pre', { overflow: 'auto' });

scoped('ul, ol', { listStyle: 'none' });

scoped('[disabled]', { cursor: 'not-allowed', opacity: 0.35 });
