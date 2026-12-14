import { useMemo, useState } from 'react';
import {
  Button,
  Popover,
  SearchField,
  SegmentedControl,
  type SegmentedControlOption,
} from '@graphql-hive/honeycomb-primitives';
import { useShortcut } from '../../../keyboard';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { scope } from '../../../theme/scope';
import { SettingsContent } from './components/settings-content';
import { TreeContainer } from './components/tree-container';
import { useSchemaTree } from './hooks/use-schema-tree';
import { useTreeExpansion } from './hooks/use-tree-expansion';
import { activeOperationType, computePresentPaths } from './utils/present-paths';
import { flattenTree, type TabType } from './utils/tree-utils';
import { schemaTreeStyles } from './schema-tree.css';

const TAB_TYPES = ['query', 'mutation', 'subscription'] as const;

/** The tab selection can come from a manual click, so narrow it back. */
const asTabType = (value: string | null | undefined): TabType =>
  TAB_TYPES.includes(value as TabType) ? (value as TabType) : 'query';

/** The schema as a tree of fields. Ticking one adds it unless `data.permissions.readOnly` is set. */
export const SchemaTree = () => {
  const readOnly = useAppStore.use.data().permissions?.readOnly === true;
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searching, setSearching] = useState(false);
  const toggleField = useAppStore.use.toggleField();
  const showFieldTypes = useAppStore.use.showFieldTypes();
  const toggleShowFieldTypes = useAppStore.use.toggleShowFieldTypes();
  const toggleInsertionMode = useAppStore.use.toggleObjectFieldInsertionMode();
  const activeSchema = useAppStore.use.schema();
  const query = useAppStore.use.query();
  const cursor = useAppStore.use.cursor();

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

  const { roots, visibleRoots, fieldCounts, getChildren } = useSchemaTree(activeSchema, searchTerm);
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
        <div className={schemaTreeStyles.emptyState}>No schema loaded.</div>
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
    />
  );

  const tabs: SegmentedControlOption[] = [];
  if (roots.query) tabs.push({ value: 'query', label: 'Query' });
  if (roots.mutation) tabs.push({ value: 'mutation', label: 'Mutation' });
  if (roots.subscription) tabs.push({ value: 'subscription', label: 'Subscription' });

  const closeSearch = () => {
    setSearchTerm('');
    setSearching(false);
  };

  return (
    <div {...instanceAttr} className={schemaTreeStyles.container}>
      <div className={schemaTreeStyles.header}>
        {searching ? (
          <>
            <div className={schemaTreeStyles.headerSearch}>
              <SearchField
                variant="plain"
                label="Search schema"
                clearLabel="Clear search"
                placeholder="Search schema..."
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
              aria-label="Root type"
              options={tabs}
              value={activeTab}
              onValueChange={setManualTab}
            />
          </div>
        )}
        <div className={schemaTreeStyles.headerActions}>
          {searching ? (
            <Button
              iconOnly
              variant="ghost"
              size="xs"
              icon="x"
              label="Close search"
              onClick={closeSearch}
            />
          ) : (
            <Button
              iconOnly
              variant="ghost"
              size="xs"
              icon="magnifying-glass"
              label="Search schema"
              onClick={() => setSearching(true)}
            />
          )}
          <Popover
            label="Schema tree settings"
            align="end"
            trigger={
              <Button iconOnly variant="ghost" size="xs" icon="gear" label="Schema tree settings" />
            }
          >
            {/* The popover is portaled out of the tree, so it carries the scope itself. */}
            <div {...scope}>
              <SettingsContent showInsertion={!readOnly} />
            </div>
          </Popover>
        </div>
      </div>

      <div className={schemaTreeStyles.panel}>{tree}</div>
    </div>
  );
};
