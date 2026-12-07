import type { ReactElement, ReactNode } from 'react';
import { operationListStyles } from './operation-list.css';

export type OperationEntry = {
  /** The short hash. */
  hash: string;
  /** The operation's name. It truncates. */
  name: string;
  /** The request count, already formatted: "7.9K". */
  requests: ReactNode;
  /** Its share of the total, already formatted: "81%". */
  share?: ReactNode;
};

export type OperationListProps = {
  items: readonly OperationEntry[];
};

type OperationListItemProps = OperationEntry & { shares: boolean };

function OperationListItem({
  hash,
  name,
  requests,
  share,
  shares,
}: OperationListItemProps): ReactElement {
  return (
    <li className={operationListStyles.row}>
      <span className={operationListStyles.hash}>{hash}</span>
      <span className={operationListStyles.name}>{name}</span>
      <span className={operationListStyles.requests}>{requests}</span>
      {shares ? <span className={operationListStyles.share}>{share}</span> : null}
    </li>
  );
}

/** The operations in a usage list: short hash, name, request count and an optional share. */
export function OperationList({ items }: OperationListProps): ReactElement {
  const shares = items.some(item => item.share !== undefined);

  return (
    <ul className={operationListStyles.list}>
      {items.map(item => (
        <OperationListItem key={item.hash} shares={shares} {...item} />
      ))}
    </ul>
  );
}
