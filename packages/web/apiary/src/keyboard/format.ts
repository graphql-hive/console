import { isApplePlatform } from './platform';
import type { KeyToken } from './shortcuts';
import { defaultShortcutsLabels, type ShortcutsLabels } from './shortcuts.labels';

type Names = Partial<Record<string, { apple: string; other: string }>>;

const glyphs = (labels: ShortcutsLabels): Names => ({
  Mod: { apple: '⌘', other: labels.ctrlKey },
  Shift: { apple: '⇧', other: labels.shiftKey },
  Enter: { apple: '↵', other: labels.enterKey },
  Escape: { apple: '⎋', other: labels.escapeKey },
});

const spoken = (labels: ShortcutsLabels): Names => ({
  Mod: { apple: labels.commandSpoken, other: labels.controlSpoken },
  Shift: { apple: labels.shiftSpoken, other: labels.shiftSpoken },
});

/** What a key looks like on this platform. Single letters read better capitalized. */
export const formatToken = (
  token: KeyToken,
  mac = isApplePlatform(),
  labels: ShortcutsLabels = defaultShortcutsLabels,
): string => {
  const glyph = glyphs(labels)[token];
  if (glyph) return mac ? glyph.apple : glyph.other;
  return token.length === 1 ? token.toUpperCase() : token;
};

/**
 * The same combo in words. Screen readers announce `⌘⇧L` as noise, so the
 * glyphs are hidden and this is exposed alongside them.
 */
export const spokenCombo = (
  combo: readonly KeyToken[],
  mac = isApplePlatform(),
  labels: ShortcutsLabels = defaultShortcutsLabels,
): string => {
  const names = spoken(labels);
  return combo
    .map(token => {
      const name = names[token];
      if (name) return mac ? name.apple : name.other;
      return token.length === 1 ? token.toUpperCase() : token;
    })
    .join(' ');
};
