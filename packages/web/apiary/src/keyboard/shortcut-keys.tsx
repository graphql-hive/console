import { useState } from 'react';
import { KeyCombo } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../labels/use-labels';
import { formatToken, spokenCombo } from './format';
import { isApplePlatform } from './platform';
import { SHORTCUTS, type ShortcutId } from './shortcuts';
import type { ShortcutsLabels } from './shortcuts.labels';

export type ShortcutKeysProps = {
  shortcut: ShortcutId;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<ShortcutsLabels>;
};

/** A registered shortcut's keys as this platform draws them, one string per key. */
export const useShortcutKeys = (shortcut: ShortcutId): string[] => {
  const labels = useLabels('shortcuts');
  // eslint-disable-next-line react/hook-use-state
  const [mac] = useState(isApplePlatform);
  return SHORTCUTS[shortcut].combo.map(token => formatToken(token, mac, labels));
};

/** The keys of a registered shortcut, read from the registry so they cannot drift from what fires. */
export const ShortcutKeys = ({ shortcut, labels: own }: ShortcutKeysProps) => {
  const labels = useLabels('shortcuts', own);
  // eslint-disable-next-line react/hook-use-state
  const [mac] = useState(isApplePlatform);
  const combo = SHORTCUTS[shortcut].combo;

  return (
    <span role="img" aria-label={spokenCombo(combo, mac, labels)}>
      <KeyCombo keys={combo.map(token => formatToken(token, mac, labels))} size="sm" />
    </span>
  );
};
