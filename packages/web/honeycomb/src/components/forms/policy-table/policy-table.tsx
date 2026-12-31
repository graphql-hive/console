import type { ReactElement, ReactNode } from 'react';
import {
  Button,
  Checkbox,
  Row,
  SegmentedControl,
  Stack,
  Status,
  type SegmentedControlOption,
  type StatusProps,
} from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';
import {
  PolicyRuleOptions,
  type PolicyRuleOption,
  type PolicyRuleOptionsLabels,
} from './policy-rule-options';
import { policyTableStyles as styles } from './policy-table.css';

export type PolicyRule = {
  id: string;
  /** The rule's name: "require-description". */
  name: string;
  /** What the rule asks for, in a sentence. */
  description: ReactNode;
  /**
   * `on` and `off` are rules this page sets. `inherited` is set by the organization, and
   * `overridden` is one of those with this project's own severity.
   */
  state: 'on' | 'off' | 'inherited' | 'overridden';
  /** The picked severity's value, for `on` and `overridden`. */
  severity?: string;
  /** For `inherited`: the organization's severity, as a Status. */
  inherited?: { tone: NonNullable<StatusProps['tone']>; label: string };
  /** For `overridden`: what the organization sets, under the description. */
  note?: ReactNode;
  /** The rule's own options. An `on` rule with any gets an Options button. */
  options?: readonly PolicyRuleOption[];
  optionsOpen?: boolean;
};

export type PolicyTableLabels = PolicyRuleOptionsLabels & {
  /** Names the table for assistive technology. */
  table: string;
  columns: { enabled: string; rule: string; options: string; severity: string; action: string };
  /** The severity cell of a rule that is off: "Off". */
  off: string;
  /** Shown for a moment in the row whose change was just saved: "Saved". */
  saved: string;
  options: string;
  override: string;
  /** Goes back to the organization's severity: "Use acme's". */
  useInherited: string;
  /** Names a rule's checkbox: `name => "Turn on require-description"`. */
  enable: (name: string) => string;
  /** Names a rule's severity control: `name => "Severity of require-description"`. */
  severityOf: (name: string) => string;
};

export type PolicyTableProps = {
  /** `checkbox` for rules this page can turn on, `inherited` for rules from the organization. */
  columns: 'checkbox' | 'inherited';
  rules: readonly PolicyRule[];
  /** The severities a rule can have: Warning and Error, with Off for an overridden rule. */
  severities: readonly SegmentedControlOption[];
  /** Shows everything and lets nothing change. */
  viewOnly?: boolean;
  /**
   * The rule whose change was saved last. Its row says so for a moment, beside the severity, each
   * time `at` changes.
   */
  saved?: { id: string; at: number };
  onEnabledChange?: (id: string, enabled: boolean) => void;
  onSeverityChange?: (id: string, severity: string) => void;
  onOptionsOpenChange?: (id: string, open: boolean) => void;
  onOverride?: (id: string) => void;
  onUseInherited?: (id: string) => void;
  labels: PolicyTableLabels;
};

function RuleCell({ rule }: { rule: PolicyRule }): ReactElement {
  return (
    <Stack gap={0.5} render={<span />}>
      <span className={styles.ruleName}>{rule.name}</span>
      <span className={styles.ruleDescription}>{rule.description}</span>
      {rule.state === 'overridden' && rule.note ? (
        <span className={styles.ruleNote}>{rule.note}</span>
      ) : null}
    </Stack>
  );
}

/**
 * Figma's Policy table: PolicyTableHeader, a PolicyRuleRow per rule and its PolicyRuleOptions
 * under the row when open. The app holds every rule's state.
 */
export function PolicyTable({
  columns: kind,
  rules,
  severities,
  viewOnly = false,
  saved,
  onEnabledChange,
  onSeverityChange,
  onOptionsOpenChange,
  onOverride,
  onUseInherited,
  labels,
}: PolicyTableProps): ReactElement {
  const severityControl = (rule: PolicyRule): ReactNode => {
    if (rule.state === 'off') return <span className={styles.off}>{labels.off}</span>;
    if (rule.state === 'inherited') {
      return rule.inherited ? (
        <Status tone={rule.inherited.tone}>{rule.inherited.label}</Status>
      ) : null;
    }
    return (
      <SegmentedControl
        size="sm"
        aria-label={labels.severityOf(rule.name)}
        value={rule.severity}
        disabled={viewOnly}
        onValueChange={value => onSeverityChange?.(rule.id, value)}
        options={
          rule.state === 'on' ? severities.filter(option => option.value !== 'off') : severities
        }
      />
    );
  };

  const severity = (rule: PolicyRule): ReactNode => (
    <Row gap={2} render={<span />}>
      {severityControl(rule)}
      {saved?.id === rule.id ? (
        <span key={saved.at} className={styles.saved} role="status">
          {labels.saved}
        </span>
      ) : null}
    </Row>
  );

  const rule: TableColumn<PolicyRule> = {
    key: 'rule',
    header: labels.columns.rule,
    kind: 'custom',
    render: row => <RuleCell rule={row} />,
  };

  const columns: TableColumn<PolicyRule>[] =
    kind === 'checkbox'
      ? [
          {
            key: 'enabled',
            header: labels.columns.enabled,
            width: 24,
            kind: 'custom',
            render: row => (
              <Checkbox
                aria-label={labels.enable(row.name)}
                checked={row.state === 'on'}
                disabled={viewOnly}
                onCheckedChange={checked => onEnabledChange?.(row.id, checked)}
              />
            ),
          },
          rule,
          {
            key: 'options',
            header: labels.columns.options,
            width: 140,
            kind: 'custom',
            render: row =>
              row.state === 'on' && row.options?.length ? (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-expanded={!!row.optionsOpen}
                  onClick={() => onOptionsOpenChange?.(row.id, !row.optionsOpen)}
                >
                  {labels.options}
                </Button>
              ) : null,
          },
          {
            key: 'severity',
            header: labels.columns.severity,
            width: 200,
            kind: 'custom',
            render: severity,
          },
        ]
      : [
          rule,
          {
            key: 'severity',
            header: labels.columns.severity,
            width: 240,
            kind: 'custom',
            render: severity,
          },
          {
            key: 'action',
            header: labels.columns.action,
            width: 150,
            align: 'end',
            kind: 'custom',
            render: row => {
              if (viewOnly || row.state === 'on' || row.state === 'off') return null;
              const overridden = row.state === 'overridden';
              return (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => (overridden ? onUseInherited : onOverride)?.(row.id)}
                >
                  {overridden ? labels.useInherited : labels.override}
                </Button>
              );
            },
          },
        ];

  return (
    <Table
      label={labels.table}
      density="comfortable"
      columns={columns}
      rows={rules}
      rowKey={row => row.id}
      rowDetail={row =>
        row.state === 'on' && row.optionsOpen && row.options?.length ? (
          <PolicyRuleOptions options={row.options} disabled={viewOnly} labels={labels} />
        ) : undefined
      }
    />
  );
}
