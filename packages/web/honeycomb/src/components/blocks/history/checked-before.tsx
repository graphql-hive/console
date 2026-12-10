import type { ReactElement, ReactNode } from 'react';
import { Link, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { historyStyles as styles } from './history.css';

export type CheckedBeforeProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** The block's name: "Checked before". */
  label: string;
  /** What the check found, in a sentence. */
  children: ReactNode;
  /** To the check: "Open check". */
  link?: LinkProps;
};

/** Figma's Checked before: the schema check that ran on a version's commit, in a tray. */
export function CheckedBefore({
  label,
  children,
  link,
  variant = 'tray',
  ...style
}: CheckedBeforeProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={label}>
      <div className={styles.list}>
        <p className={styles.check}>{children}</p>
        {link ? <Link {...link} /> : null}
      </div>
    </Block>
  );
}
