import { useMemo, useState } from 'react';
import {
  Button,
  Popover,
  SearchField,
  SegmentedControl,
  type SegmentedControlOption,
} from '@graphql-hive/honeycomb-primitives';
import { useShortcut } from '../../../keyboard';
import { useLabels } from '../../../labels/use-labels';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { scope } from '../../../theme/scope';
import { SettingsContent } from './components/settings-content';
import { TreeContainer } from './components/tree-container';
import { useSchemaTree } from './hooks/use-schema-tree';
import { useTreeExpansion } from './hooks/use-tree-expansion';
import type { SchemaTreeLabels } from './schema-tree.labels';
import { activeOperationType, computePresentPaths } from './utils/present-paths';
import { flattenTree, type TabType } from './utils/tree-utils';
import { schemaTreeStyles } from './schema-tree.css';

const TAB_TYPES = ['query', 'mutation', 'subscription'] as const;

/** The tab selection can come from a manual click, so narrow it back. */
const asTabType = (value: string | null | undefined): TabType =>
  TAB_TYPES.includes(value as TabType) ? (value as TabType) : 'query';

export type SchemaTreeProps = {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<SchemaTreeLabels>;
};

/** The schema as a tree of fields. Ticking one adds it unless `data.permissions.readOnly` is set. */
export const SchemaTree = ({ labels: own }: SchemaTreeProps = {}) => {
  const labels = useLabels('schemaTree', own);
  const readOnly = useAppStore.use.data().permissions?.readOnly === true;
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searching, setSearching] = useState(false);
  const {
    toggleField,
    showFieldTypes,
    toggleShowFieldTypes,
    toggleObjectFieldInsertionMode: toggleInsertionMode,
    schema: activeSchema,
    query,
    cursor,
  } = useAppStore.pick(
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
        <div className={schemaTreeStyles.emptyState}>{labels.noSchema}</div>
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

  const tabs: SegmentedControlOption[] = [];
  if (roots.query) tabs.push({ value: 'query', label: labels.query });
  if (roots.mutation) tabs.push({ value: 'mutation', label: labels.mutation });
  if (roots.subscription) tabs.push({ value: 'subscription', label: labels.subscription });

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
        <div className={schemaTreeStyles.headerActions}>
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
            {/* The popover is portaled out of the tree, so it carries the scope itself. */}
            <div {...scope}>
              <SettingsContent showInsertion={!readOnly} labels={labels} />
            </div>
          </Popover>
        </div>
      </div>

      <div className={schemaTreeStyles.panel}>{tree}</div>
    </div>
  );
};
