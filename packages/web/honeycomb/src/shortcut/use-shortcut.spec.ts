import { matchesShortcut } from './use-shortcut';

const press = (
  key: string,
  held: Partial<Record<'meta' | 'ctrl' | 'shift' | 'alt', boolean>> = {},
) => ({
  key,
  metaKey: !!held.meta,
  ctrlKey: !!held.ctrl,
  shiftKey: !!held.shift,
  altKey: !!held.alt,
});

describe('matchesShortcut', () => {
  it('needs the modifiers that are shown, and no others', () => {
    expect(matchesShortcut(press('\\', { meta: true }), ['⌘', '\\'])).toBe(true);
    expect(matchesShortcut(press('\\', { ctrl: true }), ['⌘', '\\'])).toBe(true);
    expect(matchesShortcut(press('\\'), ['⌘', '\\'])).toBe(false);
    expect(matchesShortcut(press('k', { meta: true, shift: true }), ['⌘', 'K'])).toBe(false);
    expect(matchesShortcut(press('P', { meta: true, shift: true }), ['⌘', '⇧', 'P'])).toBe(true);
  });

  it('takes a plain key in either case, and a shifted character without ⇧', () => {
    expect(matchesShortcut(press('c'), ['C'])).toBe(true);
    expect(matchesShortcut(press('c', { meta: true }), ['C'])).toBe(false);
    expect(matchesShortcut(press('?', { shift: true }), ['?'])).toBe(true);
  });
});
