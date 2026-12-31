import { useMemo } from 'react';
import { parse, print } from 'graphql';
import { ActionLink, Button, Row } from '@graphql-hive/honeycomb-primitives';
import { Editor } from '../../../bricks/editor/editor';
import { useCopy } from '../../copy-text';
import type { PlanFetch } from './plan';
import type { QueryPlanLabels } from './query-plan.labels';
import { queryPlanStyles as styles } from './query-plan.css';

const pretty = (operation: string) => {
  try {
    return print(parse(operation));
  } catch {
    return operation;
  }
};

const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <div className={styles.detailRow}>
    <span className={styles.detailLabel}>{label}</span>
    <span className={styles.detailValue}>{value}</span>
  </div>
);

// What one fetch does: where its result lands, what it needs first, and what goes to the subgraph.
export const QueryPlanFetchDetail = ({
  fetch,
  onClose,
  labels,
}: {
  fetch: PlanFetch;
  onClose: () => void;
  labels: QueryPlanLabels;
}) => {
  const copy = useCopy();
  const operation = useMemo(() => pretty(fetch.operation), [fetch.operation]);
  const rows: [label: string, value: string][] = [
    ...fetch.paths.map((path): [string, string] => [labels.landsAt, path]),
    ...(fetch.requires ? [[labels.requires, fetch.requires] as [string, string]] : []),
    ...(fetch.variables.length > 0
      ? [[labels.variables, fetch.variables.map(name => `$${name}`).join(' ')] as [string, string]]
      : []),
    ...(fetch.operationKind ? [[labels.sends, fetch.operationKind] as [string, string]] : []),
  ];

  return (
    <div className={styles.detail} role="region" aria-label={labels.fetchRegion(fetch.service)}>
      <Row gap={2}>
        <span className={styles.detailTitle}>{fetch.service}</span>
        <span className={styles.detailKind}>
          {fetch.batch ? labels.batchFetchKind : labels.fetchKind}
        </span>
        <Button
          iconOnly
          variant="ghost"
          size="sm"
          icon="x"
          label={labels.close}
          onClick={onClose}
        />
      </Row>
      {rows.map(([label, value]) => (
        <DetailRow key={`${label}-${value}`} label={label} value={value} />
      ))}
      <div className={styles.detailCode}>
        <Editor
          language="graphql"
          value={operation}
          readOnly
          label={labels.operationLabel}
          height="auto"
        />
      </div>
      <div>
        <ActionLink
          kind="inline"
          action={{
            label: labels.copyOperation,
            onClick: () => copy(operation, labels.copiedOperation),
          }}
        />
      </div>
    </div>
  );
};
