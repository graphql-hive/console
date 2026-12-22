import { useMemo, useState } from 'react';
import { ActionLink, Checkbox, Icon, Row, SectionHead } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick, useAppValue } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { fieldNote } from '../../../store/slices/data/field-note';
import type { LabNoSchema } from '../../panes/document-pane/document-pane';
import { PaneHead, PaneMessage } from '../pane/pane';
import { computePresentPaths } from '../schema-tree/utils/present-paths';
import {
  browseRoots,
  browseView,
  fieldAt,
  typeAt,
  type BrowseEntry,
  type BrowsePath,
  type BrowseRoot,
} from './browse-schema';
import type { SchemaBrowserLabels } from './schema-browser.labels';
import { schemaBrowserStyles as styles } from './schema-browser.css';

type Crumb = { label: string; path: BrowsePath | undefined };

// A step of the path, with the caret after it. Without `onOpen` it is the field that led here,
// which is not a place to go back to.
const CrumbItem = ({ label, onOpen }: { label: string; onOpen?: () => void }) => (
  <>
    {onOpen ? (
      <button type="button" className={styles.crumb} onClick={onOpen}>
        {label}
      </button>
    ) : (
      <span className={styles.crumbVia}>{label}</span>
    )}
    <Icon name="caret-right" />
  </>
);

const BrowseRootItem = ({
  root,
  onOpen,
  labels,
}: {
  root: BrowseRoot;
  onOpen: () => void;
  labels: SchemaBrowserLabels;
}) => (
  <div className={styles.row}>
    <div className={styles.rowText}>
      <div className={styles.rowHead}>
        <button type="button" className={styles.rowNameButton} onClick={onOpen}>
          {root.name}
        </button>
        <span className={styles.help}>{labels.fields(root.fieldCount)}</span>
      </div>
      <div className={styles.rowDescription}>{root.description}</div>
    </div>
  </div>
);

type BrowseEntryItemProps = {
  entry: BrowseEntry;
  /** Left out when the entry cannot be added: an enum value, a union member, or a read-only browser. */
  check?: { checked: boolean; onToggle: () => void };
  onOpen?: () => void;
  /** What the host says about the field, at the end of its first line. */
  note?: string;
  labels: SchemaBrowserLabels;
};

const BrowseEntryItem = ({ entry, check, onOpen, note, labels }: BrowseEntryItemProps) => (
  <div className={styles.row}>
    {check ? (
      <div className={styles.rowCheck}>
        <Checkbox
          aria-label={labels.add(entry.name)}
          checked={check.checked}
          onCheckedChange={check.onToggle}
        />
      </div>
    ) : null}
    <div className={styles.rowText}>
      <div className={styles.rowHead}>
        {entry.type && onOpen ? (
          <button
            type="button"
            className={styles.rowOpen}
            aria-label={labels.browse(entry.name, entry.type)}
            onClick={onOpen}
          >
            <span className={styles.rowName}>{entry.signature}</span>
            <span className={styles.rowType}>{entry.type}</span>
          </button>
        ) : (
          <span className={styles.rowName}>{entry.signature}</span>
        )}
        {note ? <span className={styles.rowNote}>{note}</span> : null}
      </div>
      {entry.description ? <div className={styles.rowDescription}>{entry.description}</div> : null}
    </div>
  </div>
);

export type SchemaBrowserProps = {
  /** What to say when there is no schema, in the host's words. */
  noSchema?: LabNoSchema;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<SchemaBrowserLabels>;
};

/**
 * The schema one type at a time: where you are as a path, what the type is, and its fields with
 * their descriptions. A field's type opens that type; its checkbox adds it to the operation unless
 * the host's `data.permissions.readOnly` says fields cannot be added.
 */
export const SchemaBrowser = ({ noSchema, labels: own }: SchemaBrowserProps = {}) => {
  const labels = useLabels('schemaBrowser', own);
  const { permissions, annotations, tags } = useAppValue('data');
  const readOnly = permissions?.readOnly === true;
  const { schema, query, cursor, toggleField } = useAppPick(
    'schema',
    'query',
    'cursor',
    'toggleField',
  );
  const instanceAttr = useInstanceAttr();

  const [path, setPath] = useState<BrowsePath>();
  const activePaths = useMemo(() => computePresentPaths(query, cursor), [query, cursor]);
  // A path the schema no longer has falls back to the root.
  const type = schema && path ? typeAt(schema, path) : undefined;
  // Built once per type, so typing in the editor does not build the page again.
  const view = useMemo(
    () =>
      type
        ? browseView(type, {
            fields: labels.fieldsHeading,
            values: labels.valuesHeading,
            possibleTypes: labels.possibleTypesHeading,
          })
        : undefined,
    [type, labels],
  );

  if (!schema) {
    return (
      <div {...instanceAttr} className={styles.container}>
        <PaneMessage
          title={noSchema?.title}
          body={noSchema?.body ?? labels.noSchema}
          action={
            noSchema?.link ? <ActionLink kind="external" action={noSchema.link} /> : undefined
          }
        />
      </div>
    );
  }

  const roots = browseRoots(schema, {
    query: labels.queryDescription,
    mutation: labels.mutationDescription,
    subscription: labels.subscriptionDescription,
  });
  const at = type ? path : undefined;
  // The field that was followed to get here, with what it says about itself.
  const via = at && at.fields.length > 0 ? fieldAt(schema, at) : undefined;

  const crumbs: Crumb[] = [{ label: labels.root, path: undefined }];
  if (at) {
    const root = roots.find(candidate => candidate.rootOperation === at.rootOperation);
    crumbs.push({ label: root?.name ?? at.rootOperation, path: { ...at, fields: [] } });
    for (const [index, field] of at.fields.entries()) {
      crumbs.push({ label: field, path: { ...at, fields: at.fields.slice(0, index + 1) } });
    }
  }
  // The last crumb names the type on screen, which for a field is not the field's own name.
  const viaCrumb = at !== undefined && at.fields.length > 0;
  // The field that led here and the type it returns are this page, so neither is a link.
  const current = viaCrumb ? view?.name : crumbs.pop()?.label;

  return (
    <div {...instanceAttr} className={styles.container}>
      <PaneHead kind="schemaBrowser">
        <nav aria-label={labels.path} className={styles.path}>
          {crumbs.map((crumb, index) => (
            <CrumbItem
              key={index}
              label={crumb.label}
              onOpen={
                viaCrumb && index === crumbs.length - 1 ? undefined : () => setPath(crumb.path)
              }
            />
          ))}
          <span className={styles.crumbCurrent} aria-current="location">
            {current}
          </span>
        </nav>
      </PaneHead>

      <div className={styles.body}>
        <div className={styles.about}>
          <Row gap={2} align="baseline">
            <span className={styles.aboutName}>{view?.name ?? labels.root}</span>
            <span className={styles.help}>{view?.kind ?? labels.rootKind}</span>
          </Row>
          {via ? (
            <div className={styles.aboutVia}>
              <span className={styles.rowName}>{via.signature}</span>
              <span className={styles.aboutReturns}>{labels.returns(via.type ?? '')}</span>
            </div>
          ) : null}
          {via?.description ? (
            <div className={styles.aboutDescription}>{via.description}</div>
          ) : null}
          <div className={styles.aboutDescription}>
            {view ? view.description : labels.rootDescription}
          </div>
          {view ? null : <div className={styles.help}>{labels.rootTypes(roots.length)}</div>}
        </div>

        {at && view ? (
          <>
            {view.section ? (
              <div className={styles.section}>
                <SectionHead label={view.section} />
              </div>
            ) : null}
            {view.entries.map(entry => {
              const fields = [...at.fields, entry.name];
              const id = [at.rootOperation, ...fields].join('.');
              return (
                <BrowseEntryItem
                  key={entry.name}
                  entry={entry}
                  check={
                    entry.field && !readOnly
                      ? {
                          checked: activePaths.has(id),
                          onToggle: () =>
                            toggleField({ rootOperation: at.rootOperation, path: fields }),
                        }
                      : undefined
                  }
                  onOpen={entry.field ? () => setPath({ ...at, fields }) : undefined}
                  note={
                    entry.field
                      ? fieldNote({ annotations, tags }, `${view.name}.${entry.name}`)
                      : undefined
                  }
                  labels={labels}
                />
              );
            })}
          </>
        ) : (
          <>
            <div className={styles.section}>
              <SectionHead label={labels.rootTypesHeading} />
            </div>
            {roots.map(root => (
              <BrowseRootItem
                key={root.rootOperation}
                root={root}
                onOpen={() => setPath({ rootOperation: root.rootOperation, fields: [] })}
                labels={labels}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
};
