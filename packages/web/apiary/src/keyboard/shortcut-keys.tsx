import { useState } from 'react';
import { KeyCombo } from '@graphql-hive/honeycomb-primitives';
import { formatToken, spokenCombo } from './format';
import { isApplePlatform } from './platform';
import { SHORTCUTS, type ShortcutId } from './shortcuts';

export type ShortcutKeysProps = {
  shortcut: ShortcutId;
};

/** The keys of a registered shortcut, read from the registry so they cannot drift from what fires. */
export const ShortcutKeys = ({ shortcut }: ShortcutKeysProps) => {
  // eslint-disable-next-line react/hook-use-state
  const [mac] = useState(isApplePlatform);
  const combo = SHORTCUTS[shortcut].combo;

  return (
    <span role="img" aria-label={spokenCombo(combo, mac)}>
      <KeyCombo keys={combo.map(token => formatToken(token, mac))} size="sm" />
    </span>
  );
};
