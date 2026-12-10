import type { ReactElement, ReactNode } from 'react';
import { Button, Link, type LinkAction } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { cdnStyles as styles } from './cdn.css';

export type CdnNoteProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** The block's name: "Serving now", "Token", "Mirror". */
  title: string;
  /** A sentence or two. */
  children: ReactNode;
  /** A URL under the text, to read whole. */
  code?: string;
  /** Copies `code`. */
  copy?: { label: string; onClick: () => void };
  /** Where to go from here: "Open version". */
  link?: LinkAction;
};

/** Figma's trays beside the CDN page: what is served now, which token to use, and the mirror. */
export function CdnNote({
  title,
  children,
  code,
  copy,
  link,
  variant = 'tray',
  ...style
}: CdnNoteProps): ReactElement {
  const { label: linkLabel, ...linkProps } = link ?? { label: undefined };
  return (
    <Block {...style} variant={variant} label={title}>
      <div className={styles.note}>
        <p className={styles.noteText}>{children}</p>
        {code ? <code className={styles.noteCode}>{code}</code> : null}
        {copy ? (
          <span className={styles.start}>
            <Button variant="secondary" size="sm" onClick={copy.onClick}>
              {copy.label}
            </Button>
          </span>
        ) : null}
        {link ? (
          <span className={styles.start}>
            <Link kind="internal" {...linkProps}>
              {linkLabel}
            </Link>
          </span>
        ) : null}
      </div>
    </Block>
  );
}
