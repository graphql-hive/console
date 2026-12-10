import type { ReactElement, ReactNode } from 'react';
import { Link, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';
import { Block, type BlockProps } from '../block/block';

export type RuleElsewhere = {
  /** "Schema policy", "Contracts". */
  rule: string;
  /** Its current value: "12 rules, 3 fail the check". */
  now: ReactNode;
  /** To the page where it is set: "Project policy". */
  link: LinkProps;
};

export type RulesElsewhereProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels' | 'loading'
> & {
  rules: readonly RuleElsewhere[];
  labels: {
    /** The block's name: "Also part of a check". */
    title: string;
    columns: { rule: string; now: string; setIn: string };
  };
};

function columns(labels: RulesElsewhereProps['labels']['columns']): TableColumn<RuleElsewhere>[] {
  return [
    {
      key: 'rule',
      header: labels.rule,
      width: 160,
      font: 'interface',
      tone: 'primary',
      value: row => row.rule,
    },
    { key: 'now', header: labels.now, font: 'interface', tone: 'secondary', value: row => row.now },
    {
      key: 'setIn',
      header: labels.setIn,
      width: 200,
      align: 'end',
      kind: 'custom',
      interactive: true,
      render: row => <Link {...row.link} />,
    },
  ];
}

/**
 * Figma's Also part of a check block: the rules a check applies that are set on another page,
 * each with its current value and a link to that page.
 */
export function RulesElsewhere({ rules, labels, ...block }: RulesElsewhereProps): ReactElement {
  return (
    <Block {...block} label={labels.title}>
      <Table
        label={labels.title}
        density="comfortable"
        columns={columns(labels.columns)}
        rows={rules}
        rowKey={row => row.rule}
      />
    </Block>
  );
}
