import sprite from './icons.svg?raw';
import { expect, it } from 'vitest';
import { iconNames } from './icon';

it('has one symbol in the sprite for every icon name', () => {
  const symbols = [...sprite.matchAll(/<symbol id="([^"]+)"/g)].map(match => match[1]);

  expect(symbols).toEqual(iconNames);
});
