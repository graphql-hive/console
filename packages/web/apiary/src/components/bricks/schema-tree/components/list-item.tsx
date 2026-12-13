import { forwardRef } from 'react';
import { Button } from '@graphql-hive/honeycomb-primitives';
import type { ToggleFieldTarget } from '../../../../store';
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
  'data-index'?: number;
};

/** Matches the indent the nested lists used before the tree was flattened. */
const INDENT_PX = 20;
/** Where a column's rail sits, lining up with the tick on the rows below it. */
const GUIDE_OFFSET_PX = 12;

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
    'data-index': dataIndex,
  },
  ref,
) {
  const { node, depth, hasChildren, isExpanded, guides } = row;

  // Special handling for ARGUMENTS node
  const isArgumentsNode = node.type === 'arguments';

  const toggleTarget = onToggle && toggleTargetFor(node);
  const typeLabel = showTypes ? typeLabelFor(node) : undefined;
  const handleToggle = () => {
    if (onToggle && toggleTarget) onToggle(toggleTarget);
  };

  const canToggle = !!onToggle && (node.type === 'field' || node.type === 'argument');

  return (
    <div
      className={schemaTreeStyles.listItem}
      ref={ref}
      data-index={dataIndex}
      role="treeitem"
      aria-level={depth + 1}
      aria-expanded={hasChildren ? isExpanded : undefined}
      aria-selected={toggleTarget ? activePaths.has(node.id) : false}
      tabIndex={isTabStop ? 0 : -1}
      onFocus={() => onFocus(node.id)}
      onKeyDown={onKeyDown}
      style={{ paddingInlineStart: depth * INDENT_PX }}
    >
      {guides.map((continues, column) => {
        // A finished column draws nothing except on the row it ends at, where
        // the stub forms the elbow with that row's horizontal tick.
        const isOwnColumn = column === guides.length - 1;
        if (!continues && !isOwnColumn) return null;

        return (
          <span
            aria-hidden="true"
            className={schemaTreeStyles.listItemGuide({ continues })}
            key={column}
            style={{ left: GUIDE_OFFSET_PX + column * INDENT_PX }}
          />
        );
      })}
      <div
        className={schemaTreeStyles.listItemInner({
          withIndentLine: depth !== 0,
        })}
      >
        {hasChildren ? (
          <Button
            iconOnly
            variant="ghost"
            size="xs"
            icon={isExpanded ? 'caret-down' : 'caret-right'}
            label={`${isExpanded ? 'Collapse' : 'Expand'} ${node.name}`}
            tabIndex={-1}
            onClick={() => onToggleExpand(node.id)}
          />
        ) : (
          <div className={schemaTreeStyles.listItemLeafIndicatorContainer} />
        )}

        <div className={schemaTreeStyles.listItemDetail}>
          {isArgumentsNode ? (
            <span className={schemaTreeStyles.listItemArgumentsLabel}>{node.name}</span>
          ) : canToggle ? (
            // A native button so clicking the name toggles the field/argument
            // into the document. Keyboard users activate the row itself, so it
            // stays out of the tab order.
            <button
              type="button"
              className={`${schemaTreeStyles.listItemNameButton} ${schemaTreeStyles.listItemName({
                active: activePaths.has(node.id),
              })}`}
              onClick={handleToggle}
              tabIndex={-1}
            >
              {node.name}
            </button>
          ) : (
            <span
              className={schemaTreeStyles.listItemName({
                active: activePaths.has(node.id),
              })}
            >
              {node.name}
            </span>
          )}
          {/* Outside the name button on purpose: it is a label, not part of
              what clicking the field toggles into the document. */}
          {typeLabel && <span className={schemaTreeStyles.listItemTypeLabel}>{typeLabel}</span>}
        </div>
      </div>
    </div>
  );
});
