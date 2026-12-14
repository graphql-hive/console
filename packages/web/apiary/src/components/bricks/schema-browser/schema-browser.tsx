import { Fragment, useMemo, useState } from 'react';
import { Checkbox, Icon, SectionHead } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { fieldNote } from '../../../store/slices/data/field-note';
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
import { schemaBrowserStyles as styles } from './schema-browser.css';

type Crumb = { label: string; path: BrowsePath | undefined };

const BrowseRootItem = ({ root, onOpen }: { root: BrowseRoot; onOpen: () => void }) => (
  <div className={styles.row}>
    <div className={styles.rowText}>
      <div className={styles.rowHead}>
        <button type="button" className={styles.rowNameButton} onClick={onOpen}>
          {root.name}
        </button>
        <span className={styles.help}>
          {root.fieldCount === 1 ? '1 field' : `${root.fieldCount} fields`}
        </span>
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
};

const BrowseEntryItem = ({ entry, check, onOpen, note }: BrowseEntryItemProps) => (
  <div className={styles.row}>
    {check ? (
      <div className={styles.rowCheck}>
        <Checkbox
          aria-label={`Add ${entry.name}`}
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
            aria-label={`Browse ${entry.name}, ${entry.type}`}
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

/**
 * The schema one type at a time: where you are as a path, what the type is, and its fields with
 * their descriptions. A field's type opens that type; its checkbox adds it to the operation unless
 * the host's `data.permissions.readOnly` says fields cannot be added.
 */
export const SchemaBrowser = () => {
  const { permissions, annotations, tags } = useAppStore.use.data();
  const readOnly = permissions?.readOnly === true;
  const schema = useAppStore.use.schema();
  const query = useAppStore.use.query();
  const cursor = useAppStore.use.cursor();
  const toggleField = useAppStore.use.toggleField();
  const instanceAttr = useInstanceAttr();

  const [path, setPath] = useState<BrowsePath>();
  const activePaths = useMemo(() => computePresentPaths(query, cursor), [query, cursor]);

  if (!schema) {
    return (
      <div {...instanceAttr} className={styles.container}>
        <div className={styles.message}>No schema loaded.</div>
      </div>
    );
  }

  const roots = browseRoots(schema);
  // A path the schema no longer has falls back to the root.
  const type = path ? typeAt(schema, path) : undefined;
  const at = type ? path : undefined;
  const view = type ? browseView(type) : undefined;
  // The field that was followed to get here, with what it says about itself.
  const via = at && at.fields.length > 0 ? fieldAt(schema, at) : undefined;

  const crumbs: Crumb[] = [{ label: 'Root', path: undefined }];
  if (at) {
    const root = roots.find(candidate => candidate.rootOperation === at.rootOperation);
    crumbs.push({ label: root?.name ?? at.rootOperation, path: { ...at, fields: [] } });
    at.fields.forEach((field, index) => {
      crumbs.push({ label: field, path: { ...at, fields: at.fields.slice(0, index + 1) } });
    });
  }
  // The last crumb names the type on screen, which for a field is not the field's own name.
  const viaCrumb = at !== undefined && at.fields.length > 0;
  // The field that led here and the type it returns are this page, so neither is a link.
  const current = viaCrumb ? view?.name : crumbs.pop()?.label;

  return (
    <div {...instanceAttr} className={styles.container}>
      <nav aria-label="Schema path" className={styles.breadcrumb}>
        {crumbs.map((crumb, index) => (
          <Fragment key={index}>
            {viaCrumb && index === crumbs.length - 1 ? (
              <span className={styles.crumbVia}>{crumb.label}</span>
            ) : (
              <button type="button" className={styles.crumb} onClick={() => setPath(crumb.path)}>
                {crumb.label}
              </button>
            )}
            <Icon name="caret-right" />
          </Fragment>
        ))}
        <span className={styles.crumbCurrent} aria-current="location">
          {current}
        </span>
      </nav>

      <div className={styles.body}>
        <div className={styles.about}>
          <div className={styles.aboutHead}>
            <span className={styles.aboutName}>{view?.name ?? 'Root'}</span>
            <span className={styles.help}>{view?.kind ?? 'schema'}</span>
          </div>
          {via ? (
            <div className={styles.aboutVia}>
              <span className={styles.rowName}>{via.signature}</span>
              <span className={styles.aboutReturns}>returns {via.type}</span>
            </div>
          ) : null}
          {via?.description ? (
            <div className={styles.aboutDescription}>{via.description}</div>
          ) : null}
          <div className={styles.aboutDescription}>
            {view
              ? view.description
              : 'Where every operation starts. Pick a root type to see its fields.'}
          </div>
          {view ? null : (
            <div className={styles.help}>
              {roots.length === 1 ? '1 root type' : `${roots.length} root types`}
            </div>
          )}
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
                />
              );
            })}
          </>
        ) : (
          <>
            <div className={styles.section}>
              <SectionHead label="Root types" />
            </div>
            {roots.map(root => (
              <BrowseRootItem
                key={root.rootOperation}
                root={root}
                onOpen={() => setPath({ rootOperation: root.rootOperation, fields: [] })}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
};
