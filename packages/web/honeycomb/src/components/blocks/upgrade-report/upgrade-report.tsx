import type { ReactElement, ReactNode } from 'react';
import {
  Button,
  Facts,
  type ButtonAction,
  type StatusProps,
} from '@graphql-hive/honeycomb-primitives';
import {
  CompositionErrors,
  type CompositionError,
} from '../../data/composition-errors/composition-errors';
import { SchemaChanges, type SchemaChange } from '../../data/schema-changes/schema-changes';
import { SchemaDiff, type SchemaDiffProps } from '../../data/schema-diff/schema-diff';
import { MenuEmptyState } from '../../floating/menu/menu-panel';
import { EmptyState, type EmptyStateProps } from '../../layouts/empty-state/empty-state';
import { Block } from '../block/block';
import { upgradeReportStyles as styles } from './upgrade-report.css';

export type UpgradeReportResult = {
  /** What was compared: "Supergraph", or a contract's name. */
  label: string;
  /** How it came out: "Same". */
  status: ReactNode;
  tone: StatusProps['tone'];
};

export type UpgradeReportSection =
  | {
      kind: 'errors';
      /** "What to fix". */
      label: string;
      /** How many errors there are in all. */
      count?: number;
      /** The errors to show now. */
      errors: readonly CompositionError[];
      /** Under the errors, when some are held back: "Show 10 more". */
      more?: Pick<ButtonAction, 'label' | 'onClick'>;
    }
  | {
      kind: 'results';
      /** "Output changes", "Contracts". */
      label: string;
      count?: number;
      results?: readonly UpgradeReportResult[];
      /** In place of the results, when there was nothing to compare. */
      message?: ReactNode;
    }
  | {
      kind: 'changes';
      /** "public-api changes". */
      label: string;
      changes: readonly SchemaChange[];
    }
  | ({ kind: 'diff'; id: string } & SchemaDiffProps);

export type UpgradeReportProps = {
  /** `empty` is a target with no schema yet, and `failed` a report that couldn't run. */
  state?: 'report' | 'running' | 'empty' | 'failed';
  /** What the report found, top to bottom. Results that follow each other sit closer together. */
  sections: readonly UpgradeReportSection[];
  /** For `empty`. */
  empty: Pick<EmptyStateProps, 'title' | 'docsLink'> & { message: ReactNode };
  /** For `failed`. */
  failed: { title: ReactNode; message: ReactNode; retry: string };
  onRetry: () => void;
  labels: {
    /** Names the two blocks that stand in while the report runs. */
    running: readonly [string, string];
  };
};

function ReportSection({ section }: { section: UpgradeReportSection }): ReactElement {
  if (section.kind === 'diff') {
    const { kind: _kind, id: _id, ...diff } = section;
    return <SchemaDiff {...diff} />;
  }
  if (section.kind === 'errors') {
    return (
      <Block variant="panel" label={section.label} count={section.count}>
        <div className={styles.errors}>
          <div className={styles.errorList}>
            <CompositionErrors label={section.label} errors={section.errors} />
          </div>
          {section.more ? (
            <Button variant="ghost" size="sm" onClick={section.more.onClick}>
              {section.more.label}
            </Button>
          ) : null}
        </div>
      </Block>
    );
  }
  if (section.kind === 'changes') {
    return (
      <Block variant="panel" label={section.label} count={section.changes.length}>
        <SchemaChanges label={section.label} changes={section.changes} />
      </Block>
    );
  }
  return (
    <Block label={section.label} count={section.count}>
      {section.message ? <p className={styles.message}>{section.message}</p> : null}
      {section.results ? (
        <Facts
          density="dense"
          items={section.results.map(result => ({
            label: result.label,
            value: result.status,
            kind: 'status' as const,
            tone: result.tone,
          }))}
        />
      ) : null}
    </Block>
  );
}

const keyOf = (section: UpgradeReportSection) =>
  section.kind === 'diff' ? section.id : section.label;

/** Results that follow each other become one group, so they can sit closer than other sections. */
function grouped(sections: readonly UpgradeReportSection[]): UpgradeReportSection[][] {
  const groups: UpgradeReportSection[][] = [];
  for (const section of sections) {
    const last = groups.at(-1);
    if (section.kind === 'results' && last?.[0]?.kind === 'results') {
      last.push(section);
    } else {
      groups.push([section]);
    }
  }
  return groups;
}

/**
 * Figma's UpgradeReportBody, without its side column: what composing a target on another version
 * found. What to fix, how the output changed, the supergraph diff and each contract.
 */
export function UpgradeReport({
  state = 'report',
  sections,
  empty,
  failed,
  onRetry,
  labels,
}: UpgradeReportProps): ReactElement {
  if (state === 'empty') {
    return (
      <EmptyState size="block" title={empty.title} docsLink={empty.docsLink}>
        {empty.message}
      </EmptyState>
    );
  }
  if (state === 'failed') {
    return (
      <MenuEmptyState
        icon="warning"
        title={failed.title}
        action={{ label: failed.retry, onClick: onRetry }}
      >
        {failed.message}
      </MenuEmptyState>
    );
  }
  if (state === 'running') {
    return (
      <div className={styles.sections}>
        <Block label={labels.running[0]} loading skeleton="rows" />
        <Block label={labels.running[1]} loading skeleton="list" />
      </div>
    );
  }
  return (
    <div className={styles.sections}>
      {grouped(sections).map(group =>
        group.length === 1 ? (
          <ReportSection key={keyOf(group[0]!)} section={group[0]!} />
        ) : (
          <div key={keyOf(group[0]!)} className={styles.group}>
            {group.map(section => (
              <ReportSection key={keyOf(section)} section={section} />
            ))}
          </div>
        ),
      )}
    </div>
  );
}
