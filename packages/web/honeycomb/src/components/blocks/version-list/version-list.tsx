import type { ReactElement, ReactNode } from 'react';
import type { RowLink } from '../../primitives/link/row-link';
import { RowTitle } from '../../primitives/link/row-title';
import { Status, type StatusProps } from '../../primitives/status/status';
import { listStyles } from '../../../styles/list.css';
import { versionListStyles } from './version-list.css';

/** With `href`, the whole row is the link's click target. */
export type VersionEntry = RowLink & {
  /** The version's hash: "8f3a2c1". */
  version: string;
  /** What changed, in words: "+3 fields on User, 1 description changed". */
  summary: string;
  /** When, which subgraph and who: "Today 14:02 · users subgraph · Laura". Not shown at `s`. */
  meta?: ReactNode;
  /** The verdict on the change. At `s` only the dot shows; the label is still read out. */
  status?: { tone: StatusProps['tone']; label: string };
  /** Marks the version the target serves now, with this word: "Live". Not shown at `s`. */
  live?: ReactNode;
};

export type VersionListProps = {
  /** `m` shows the full row and is for a block half the page wide or wider; `s` shows hash, summary and a dot. */
  size?: 'm' | 's';
  /** The latest schema versions, newest first. */
  items: readonly VersionEntry[];
};

type VersionListItemProps = VersionEntry & { size: NonNullable<VersionListProps['size']> };

function VersionListItem({
  size,
  version,
  summary,
  meta,
  status,
  live,
  href,
  render,
}: VersionListItemProps): ReactElement {
  const wide = size === 'm';
  return (
    <li className={versionListStyles.row({ size })}>
      <span className={versionListStyles.version({ live: live !== undefined })}>{version}</span>
      <div className={versionListStyles.body}>
        <RowTitle href={href} render={render}>
          {summary}
        </RowTitle>
        {wide && meta ? <span className={versionListStyles.meta}>{meta}</span> : null}
      </div>
      {status ? (
        <span className={versionListStyles.end}>
          <Status tone={status.tone} labelHidden={!wide}>
            {status.label}
          </Status>
        </span>
      ) : null}
      {wide && live !== undefined ? (
        <span className={`${versionListStyles.end} ${versionListStyles.live}`}>{live}</span>
      ) : null}
    </li>
  );
}

/** The latest schema versions of a target: hash, what changed, and the verdict on the change. */
export function VersionList({ size = 'm', items }: VersionListProps): ReactElement {
  return (
    <ul className={listStyles.list}>
      {items.map(item => (
        <VersionListItem key={item.version} size={size} {...item} />
      ))}
    </ul>
  );
}
