import { forwardRef } from 'react';
import { Checkbox, DisclosureCaret } from '@graphql-hive/honeycomb-primitives';
import type { ToggleFieldTarget } from '../../../../store';
import type { SchemaTreeLabels } from '../schema-tree.labels';
import { toggleTargetFor } from '../utils/toggle-target';
import type { FlatRow } from '../utils/tree-utils';
import { typeLabelFor } from '../utils/type-label';
import { schemaTreeStyles } from '../schema-tree.css';

type ListItemProps = {
  row: FlatRow;
  onToggle?: (target: ToggleFieldTarget) => void;
  onToggleExpand: (id: string) => void;
  /** Adopt this row as the tree's single tab stop. */
  onFocus: (id: string) => void;
  /** Tree-wide navigation, handled on the focused row. */
  onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
  /** Whether this row is that tab stop. */
  isTabStop: boolean;
  /** Draw the field's return type, or the argument's input type, after its name. */
  showTypes: boolean;
  activePaths: Set<string>;
  labels: SchemaTreeLabels;
  'data-index'?: number;
};

/** One level of nesting: the width of a caret. */
const INDENT_REM = 1;

export const ListItem = forwardRef<HTMLDivElement, ListItemProps>(function ListItem(
  {
    row,
    onToggle,
    onToggleExpand,
    onFocus,
    onKeyDown,
    isTabStop,
    showTypes,
    activePaths,
    labels,
    'data-index': dataIndex,
  },
  ref,
) {
  const { node, depth, hasChildren, isExpanded, position, siblings } = row;

  // Special handling for ARGUMENTS node
  const isArgumentsNode = node.type === 'arguments';

  const toggleTarget = onToggle && toggleTargetFor(node);
  const typeLabel = showTypes ? typeLabelFor(node) : undefined;
  const handleToggle = () => {
    if (onToggle && toggleTarget) onToggle(toggleTarget);
  };

  const canToggle = !!onToggle && (node.type === 'field' || node.type === 'argument');
  const active = activePaths.has(node.id);

  return (
    <div
      className={schemaTreeStyles.listItem}
      ref={ref}
      data-index={dataIndex}
      role="treeitem"
      aria-level={depth + 1}
      aria-posinset={position}
      aria-setsize={siblings}
      aria-expanded={hasChildren ? isExpanded : undefined}
      aria-selected={toggleTarget ? activePaths.has(node.id) : false}
      tabIndex={isTabStop ? 0 : -1}
      onFocus={() => onFocus(node.id)}
      onKeyDown={onKeyDown}
      style={{ paddingInlineStart: `${0.75 + depth * INDENT_REM}rem` }}
    >
      {hasChildren ? (
        <button
          type="button"
          className={schemaTreeStyles.listItemCaret}
          aria-label={isExpanded ? labels.collapse(node.name) : labels.expand(node.name)}
          tabIndex={-1}
          onClick={() => onToggleExpand(node.id)}
        >
          <DisclosureCaret open={isExpanded} />
        </button>
      ) : (
        <div className={schemaTreeStyles.listItemCaret} />
      )}

      {canToggle ? (
        <Checkbox
          aria-label={labels.add(node.name)}
          checked={active}
          onCheckedChange={handleToggle}
          tabIndex={-1}
        />
      ) : null}

      {isArgumentsNode ? (
        <span className={schemaTreeStyles.listItemArgumentsLabel}>{labels.arguments}</span>
      ) : canToggle ? (
        // A native button so clicking the name toggles the field/argument
        // into the document. Keyboard users activate the row itself, so it
        // stays out of the tab order.
        <button
          type="button"
          className={`${schemaTreeStyles.listItemNameButton} ${schemaTreeStyles.listItemName({ active })}`}
          onClick={handleToggle}
          tabIndex={-1}
        >
          {node.name}
        </button>
      ) : (
        <span className={schemaTreeStyles.listItemName({ active })}>{node.name}</span>
      )}
      {/* Outside the name button on purpose: it is a label, not part of
          what clicking the field toggles into the document. */}
      {typeLabel && <span className={schemaTreeStyles.listItemTypeLabel}>{typeLabel}</span>}
    </div>
  );
});
