import type { ReactElement, ReactNode } from 'react';
import { Tooltip, type MenuItems } from '@graphql-hive/honeycomb-primitives';
import { DropdownButton } from '../../navigation/dropdown-button/dropdown-button';
import { Block, type BlockProps } from '../block/block';
import { compositionStyles as styles } from './composition.css';

export type CompositionVersionProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  state?: 'default' | 'loading';
  /** The block's name: "Composition version". */
  label: string;
  /** The project's default version, with the row's wording. Left out where `message` says why there is none. */
  version?: {
    /** "Project default". */
    label: string;
    /** The version's name, on the button: "Composition 2". */
    name: string;
    /** The build inside the version, which moves on its own: "0.27.3". */
    build?: string;
    /** The versions to pick from. */
    items: MenuItems;
    /** Why this person can't change it. The button stays, disabled, with this in a tip. */
    disabledReason?: string;
  };
  /** In place of the version, for a method that has none. */
  message?: ReactNode;
};

/**
 * Figma's CompositionVersion: the version of composition a project's targets use unless they set
 * their own.
 */
export function CompositionVersion({
  state = 'default',
  label,
  version,
  message,
  ...style
}: CompositionVersionProps): ReactElement {
  const button = version ? (
    <DropdownButton
      size="sm"
      align="end"
      items={version.disabledReason ? undefined : version.items}
      disabled={!!version.disabledReason}
      focusableWhenDisabled
    >
      {version.name}
    </DropdownButton>
  ) : null;

  return (
    <Block {...style} label={label} loading={state === 'loading'} skeleton="list">
      {message ? <p className={styles.text}>{message}</p> : null}
      {version ? (
        <div className={styles.versionRow}>
          <span className={styles.versionLabel}>{version.label}</span>
          <span className={styles.versionValue}>
            {version.build ? <span className={styles.build}>{version.build}</span> : null}
            {version.disabledReason ? (
              <Tooltip content={version.disabledReason} describes>
                {button!}
              </Tooltip>
            ) : (
              button
            )}
          </span>
        </div>
      ) : null}
    </Block>
  );
}
