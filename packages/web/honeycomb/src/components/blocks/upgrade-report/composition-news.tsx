import type { ReactElement, ReactNode } from 'react';
import { Link, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { upgradeReportStyles as styles } from './upgrade-report.css';

export type CompositionNewsProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  /** The block's name: "New in Composition 2". */
  label: string;
  /** What changed in this version, a sentence or two each. */
  notes: readonly ReactNode[];
  /** Under the notes: "All changes". */
  link?: LinkProps;
};

function NewsNote({ children }: { children: ReactNode }): ReactElement {
  return <p className={styles.note}>{children}</p>;
}

/** Figma's New in Composition 2: what a composition version changes, in a tray beside its report. */
export function CompositionNews({
  label,
  notes,
  link,
  variant = 'tray',
  ...style
}: CompositionNewsProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={label}>
      <div className={styles.news}>
        {notes.map((note, index) => (
          <NewsNote key={index}>{note}</NewsNote>
        ))}
        {link ? <Link kind="external" {...link} /> : null}
      </div>
    </Block>
  );
}
