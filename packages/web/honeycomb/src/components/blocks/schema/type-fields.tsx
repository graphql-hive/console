import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import {
  CodeLabel,
  Icon,
  Toggle,
  Tooltip,
  type ButtonAction,
  type CodeLabelTone,
} from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn, type TableSort } from '../../data/table/table';
import { Block } from '../block/block';
import { tableStyles } from '../../data/table/table.css';
import { typeFieldsStyles as styles } from './type-page.css';

/** A label's meaning in a sentence or two, shown on hover and focus. */
export type TypeFieldTip = { title: string; body: ReactNode };

export type TypeFieldEntry = {
  /** Unique in the table: the field's name, or `field.argument`. */
  id: string;
  /** As the schema writes it: `id`, or `reviews(2 arguments)`. */
  name: string;
  type?: string;
  /** An argument sits indented under its field. */
  argument?: boolean;
  /** The row's own address, so the selected field or argument can be linked to. */
  href?: string;
  /** The router's link for the row. */
  render?: useRender.RenderProp;
  /** The row the usage under the table reports on. */
  current?: boolean;
  /** Strikes the name. */
  deprecated?: boolean;
  /** Beside a deprecated field: whether it can go. Without it the deprecated label stands alone. */
  verdict?: { tone: CodeLabelTone; label: string; tip?: TypeFieldTip };
  /** Labels after the type, such as `@override`. */
  tags?: readonly string[];
  /** The router restricts who can read the field: a shield with what a request needs. */
  access?: TypeFieldTip;
  description?: ReactNode;
  subgraphs?: readonly string[];
  /** Already formatted: "486.0K", or the word for a field nothing asked for. */
  requests?: ReactNode;
  /** Quiets the Requests cell, for a field nothing asked for. */
  unused?: boolean;
  resolved?: ReactNode;
  errors?: ReactNode;
  /** Marks an error rate worth noticing. */
  errorsHigh?: boolean;
  clients?: ReactNode;
  /** Metadata pairs, such as "owner: accounts". */
  metadata?: readonly string[];
  /**
   * The API hides the field. The row is dimmed and this label, such as `@inaccessible`, takes the
   * place of its requests. It stays folded away until Show inaccessible is on.
   */
  hidden?: string;
};

export type TypeFieldsLabels = {
  /** The block's name: "Fields", "Members" or "Values". */
  title: string;
  /** The first heading: "Field", "Member" or "Value". */
  field: string;
  subgraph: string;
  requests: string;
  resolved: string;
  errors: string;
  clients: string;
  metadata: string;
  deprecated: string;
  showDescriptions: string;
  showInaccessible: string;
};

type Switch = { on: boolean; onChange: (on: boolean) => void };

export type TypeFieldsProps = {
  labels: TypeFieldsLabels;
  fields: readonly TypeFieldEntry[];
  /** Resolved and Errors, for a gateway that reports them and a kind that has them. */
  metrics?: boolean;
  /** The Metadata column. Members, values and input fields carry none. */
  metadata?: boolean;
  /** The Subgraph column. A project with one schema has none. */
  subgraphs?: boolean;
  /** The column the rows are sorted by. The host sorts, and keeps arguments under their field. */
  sort?: TableSort;
  onSortChange?: (sort: TableSort) => void;
  /** Show descriptions. Leave out when nothing in the list has one. */
  descriptions?: Switch;
  /** Show inaccessible, which unfolds the `hidden` rows. Leave out when the API hides nothing here. */
  inaccessible?: Switch;
  /** Over the table, such as a Banner about usage Hive doesn't have. */
  notice?: ReactNode;
  /** Under the rows: how many the filters hide, and a way to clear them. */
  footer?: { text?: ReactNode; action?: ButtonAction };
  loading?: boolean;
};

type TipProps = { tip?: TypeFieldTip; children: ReactElement };

function Tip({ tip, children }: TipProps): ReactElement {
  return tip ? (
    <Tooltip title={tip.title} content={tip.body}>
      <button type="button" className={styles.tip}>
        {children}
      </button>
    </Tooltip>
  ) : (
    children
  );
}

type SignatureProps = {
  field: TypeFieldEntry;
  labels: TypeFieldsLabels;
  describe: boolean;
  link: (content: ReactNode) => ReactNode;
};

function Signature({ field, labels, describe, link }: SignatureProps): ReactElement {
  const { verdict, access } = field;
  const signature = [
    styles.signature,
    field.argument ? styles.argument : '',
    field.hidden ? styles.quiet : '',
  ].join(' ');
  return (
    <div className={signature}>
      <div className={styles.line}>
        {link(
          <>
            <span className={field.deprecated ? `${styles.name} ${styles.struck}` : styles.name}>
              {field.name}
            </span>
            {field.type === undefined ? null : (
              <>
                <span className={styles.colon}>:</span>
                <span className={styles.type}>{field.type}</span>
              </>
            )}
          </>,
        )}
        {field.tags?.map(tag => (
          <span key={tag} className={styles.extra}>
            <CodeLabel tone="info" dot={false}>
              {tag}
            </CodeLabel>
          </span>
        ))}
        {access ? (
          <span className={styles.extra}>
            <Tip tip={access}>
              <span className={styles.marker} role="img" aria-label={access.title}>
                <Icon name="shield-check" size={12} />
              </span>
            </Tip>
          </span>
        ) : null}
        {field.deprecated ? (
          <span className={styles.extra}>
            <Tip tip={verdict?.tip}>
              <CodeLabel
                tone="warning"
                dot={false}
                pair={verdict ? { tone: verdict.tone, label: verdict.label } : undefined}
              >
                {labels.deprecated}
              </CodeLabel>
            </Tip>
          </span>
        ) : null}
      </div>
      {field.description ? (
        <span
          className={tableStyles.fold}
          aria-hidden={!describe}
          {...(describe ? {} : { 'data-folded': '' })}
        >
          <span className={tableStyles.foldInner}>
            <span className={styles.description}>{field.description}</span>
          </span>
        </span>
      ) : null}
    </div>
  );
}

type MetadataProps = { pairs: readonly string[]; quiet: boolean };

/** The first pair, then a count of the rest: the column has room for one. */
function Metadata({ pairs, quiet }: MetadataProps): ReactElement | null {
  const [first, ...rest] = pairs;
  return first === undefined ? null : (
    <span className={quiet ? `${tableStyles.labels} ${styles.quiet}` : tableStyles.labels}>
      <CodeLabel truncate>{first}</CodeLabel>
      {rest.length > 0 ? <span className={tableStyles.more}>+{rest.length}</span> : null}
    </span>
  );
}

const number = (
  key: 'resolved' | 'clients',
  header: string,
  width: number,
): TableColumn<TypeFieldEntry> => ({
  key,
  header,
  align: 'end',
  width,
  sortable: true,
  tone: key === 'clients' ? 'secondary' : row => (row.unused ? 'tertiary' : 'primary'),
  value: row => row[key],
});

/**
 * Figma's Block / Fields on a type page: every field and argument of a type with its traffic. A
 * row with `href` is a link to that field's usage, and the one with `current` is filled. Members
 * and values use the same table without `metrics` and `metadata`.
 */
export function TypeFields({
  labels,
  fields,
  metrics = false,
  metadata = false,
  subgraphs = true,
  sort,
  onSortChange,
  descriptions,
  inaccessible,
  notice,
  footer,
  loading = false,
}: TypeFieldsProps): ReactElement {
  const describe = descriptions?.on ?? false;
  const columns: TableColumn<TypeFieldEntry>[] = [
    {
      key: 'name',
      header: labels.field,
      kind: 'custom',
      holdsLink: true,
      sortable: true,
      render: (row, link) => (
        <Signature field={row} labels={labels} describe={describe} link={link} />
      ),
    },
    ...(subgraphs
      ? [
          {
            key: 'subgraph',
            header: labels.subgraph,
            kind: 'labels' as const,
            width: 154,
            labels: (row: TypeFieldEntry) =>
              (row.subgraphs ?? []).map(label => ({ label, icon: 'package' as const })),
          },
        ]
      : []),
    {
      key: 'requests',
      header: labels.requests,
      kind: 'custom',
      align: 'end',
      width: 70,
      sortable: true,
      render: row =>
        row.hidden ? (
          <span className={styles.end}>
            <CodeLabel>{row.hidden}</CodeLabel>
          </span>
        ) : (
          <span className={row.unused ? `${styles.name} ${styles.quiet}` : styles.name}>
            {row.requests}
          </span>
        ),
    },
    ...(metrics
      ? [
          number('resolved', labels.resolved, 58),
          {
            key: 'errors',
            header: labels.errors,
            align: 'end',
            width: 48,
            sortable: true,
            tone: row => (row.errorsHigh ? 'danger' : row.unused ? 'tertiary' : 'primary'),
            value: row => row.errors,
          } satisfies TableColumn<TypeFieldEntry>,
        ]
      : []),
    number('clients', labels.clients, 52),
    ...(metadata
      ? [
          {
            key: 'metadata',
            header: labels.metadata,
            kind: 'custom',
            width: 146,
            render: row => <Metadata pairs={row.metadata ?? []} quiet={row.hidden !== undefined} />,
          } satisfies TableColumn<TypeFieldEntry>,
        ]
      : []),
  ];

  return (
    <Block
      variant="panel"
      label={labels.title}
      loading={loading}
      control={
        descriptions || inaccessible ? (
          <div className={styles.toggles}>
            {descriptions ? (
              <Toggle
                label={labels.showDescriptions}
                checked={descriptions.on}
                onCheckedChange={descriptions.onChange}
              />
            ) : null}
            {inaccessible && !loading ? (
              <Toggle
                label={labels.showInaccessible}
                checked={inaccessible.on}
                onCheckedChange={inaccessible.onChange}
              />
            ) : null}
          </div>
        ) : undefined
      }
    >
      <div className={styles.content}>
        {notice}
        <Table
          label={labels.title}
          columns={columns}
          rows={fields}
          rowKey={row => row.id}
          rowHref={row => row.href}
          rowRender={row => row.render}
          rowCurrent={row => row.current ?? false}
          rowQuiet={row => row.hidden !== undefined}
          rowFolded={inaccessible ? row => row.hidden !== undefined && !inaccessible.on : undefined}
          sort={sort}
          onSortChange={onSortChange}
          footer={footer}
        />
      </div>
    </Block>
  );
}
