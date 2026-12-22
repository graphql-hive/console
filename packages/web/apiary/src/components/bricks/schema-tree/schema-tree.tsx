import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionLink,
  Button,
  Popover,
  SearchField,
  SegmentedControl,
} from '@graphql-hive/honeycomb-primitives';
import { useShortcut } from '../../../keyboard';
import { useLabels } from '../../../labels/use-labels';
import {
  isOperationKind,
  operationOptions,
  type OperationKind,
} from '../../../shared/operation-kinds';
import { useAppPick, useAppValue } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import type { LabNoSchema } from '../../panes/document-pane/document-pane';
import { Scoped } from '../../primitives/scoped/scoped';
import { PaneHead, PaneMessage } from '../pane/pane';
import { SettingsContent } from './components/settings-content';
import { TreeContainer } from './components/tree-container';
import { useSchemaTree } from './hooks/use-schema-tree';
import { useTreeExpansion } from './hooks/use-tree-expansion';
import type { SchemaTreeLabels } from './schema-tree.labels';
import { activeOperationType, computePresentPaths } from './utils/present-paths';
import { flattenTree } from './utils/tree-utils';
import { schemaTreeStyles } from './schema-tree.css';

/** The tab selection can come from a manual click, so narrow it back. */
const asTabType = (value: string | null | undefined): OperationKind =>
  isOperationKind(value) ? value : 'query';

export type SchemaTreeProps = {
  /** What to say when there is no schema, in the host's words. */
  noSchema?: LabNoSchema;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<SchemaTreeLabels>;
};

/** The schema as a tree of fields. Ticking one adds it unless `data.permissions.readOnly` is set. */
export const SchemaTree = ({ noSchema, labels: own }: SchemaTreeProps = {}) => {
  const labels = useLabels('schemaTree', own);
  const readOnly = useAppValue('data').permissions?.readOnly === true;
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searching, setSearching] = useState(false);
  // Closing the search removes the field that has the focus, so the button that opens it takes it.
  const actions = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const closeSearch = () => {
    refocus.current = true;
    setSearchTerm('');
    setSearching(false);
  };
  useEffect(() => {
    if (searching || !refocus.current) return;
    refocus.current = false;
    actions.current?.querySelector('button')?.focus();
  }, [searching]);
  const {
    toggleField,
    showFieldTypes,
    toggleShowFieldTypes,
    toggleObjectFieldInsertionMode: toggleInsertionMode,
    schema: activeSchema,
    query,
    cursor,
  } = useAppPick(
    'toggleField',
    'showFieldTypes',
    'toggleShowFieldTypes',
    'toggleObjectFieldInsertionMode',
    'schema',
    'query',
    'cursor',
  );

  // Field/argument paths in the active operation, so only what you are editing
  // reads as active in the tree.
  const activePaths = useMemo(() => computePresentPaths(query, cursor), [query, cursor]);

  // Follow the active operation with the tab selection. A manual tab change
  // persists until the active operation's type changes, at which point we clear
  // the override (adjusting state during render, per the React docs).
  const activeOpType = useMemo(() => activeOperationType(query, cursor), [query, cursor]);
  const [manualTab, setManualTab] = useState<string | null>(null);
  const [seenOpType, setSeenOpType] = useState(activeOpType);
  if (activeOpType !== seenOpType) {
    setSeenOpType(activeOpType);
    setManualTab(null);
  }
  const activeTab = asTabType(manualTab ?? activeOpType);

  const { roots, visibleRoots, getChildren } = useSchemaTree(activeSchema, searchTerm);
  const { expanded, toggleExpanded } = useTreeExpansion(activeSchema);

  // Registered once for the whole brick, scoped to this instance.
  const instanceAttr = useInstanceAttr();
  useShortcut('schema-tree.toggle-field-types', toggleShowFieldTypes);
  useShortcut('schema-tree.toggle-insertion-mode', toggleInsertionMode, !readOnly);

  const rows = useMemo(
    () => flattenTree(visibleRoots[activeTab], expanded, getChildren),
    [visibleRoots, activeTab, expanded, getChildren],
  );

  if (!activeSchema) {
    return (
      <div {...instanceAttr} className={schemaTreeStyles.container}>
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

  const tree = (
    <TreeContainer
      rows={rows}
      onToggle={readOnly ? undefined : toggleField}
      onToggleExpand={toggleExpanded}
      showTypes={showFieldTypes}
      activePaths={activePaths}
      labels={labels}
    />
  );

  const tabs = operationOptions(roots, labels);

  return (
    <div {...instanceAttr} className={schemaTreeStyles.container}>
      <PaneHead kind="schemaTree">
        {searching ? (
          <>
            <div className={schemaTreeStyles.headerSearch}>
              <SearchField
                variant="plain"
                label={labels.search}
                clearLabel={labels.clearSearch}
                placeholder={labels.searchPlaceholder}
                // eslint-disable-next-line jsx-a11y/no-autofocus
                autoFocus
                value={searchTerm}
                onValueChange={setSearchTerm}
                onKeyDown={event => {
                  if (event.key === 'Escape') closeSearch();
                }}
              />
            </div>
          </>
        ) : (
          <div className={schemaTreeStyles.headerSwitch}>
            <SegmentedControl
              size="sm"
              aria-label={labels.rootType}
              options={tabs}
              value={activeTab}
              onValueChange={setManualTab}
            />
          </div>
        )}
        <div ref={actions} className={schemaTreeStyles.headerActions}>
          {searching ? (
            <Button
              iconOnly
              variant="ghost"
              size="xs"
              icon="x"
              label={labels.closeSearch}
              onClick={closeSearch}
            />
          ) : (
            <Button
              iconOnly
              variant="ghost"
              size="xs"
              icon="magnifying-glass"
              label={labels.search}
              onClick={() => setSearching(true)}
            />
          )}
          <Popover
            label={labels.settings}
            align="end"
            trigger={
              <Button iconOnly variant="ghost" size="xs" icon="gear" label={labels.settings} />
            }
          >
            <Scoped>
              <SettingsContent showInsertion={!readOnly} labels={labels} />
            </Scoped>
          </Popover>
        </div>
      </PaneHead>

      <div className={schemaTreeStyles.panel}>
        {searchTerm.trim() !== '' && rows.length === 0 ? (
          <PaneMessage
            title={labels.noMatchTitle}
            body={labels.noMatch(
              tabs.find(tab => tab.value === activeTab)?.label ?? activeTab,
              searchTerm.trim(),
            )}
          />
        ) : (
          tree
        )}
      </div>
    </div>
  );
};
