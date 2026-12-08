import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  dashboardBlockMenu,
  defaultDashboard,
  useDashboardLayout,
  type DashboardPlacement,
} from '../../../../fixtures/dashboard';
import { blockLabels, dashboardLabels, dashboardText } from '../../../../fixtures/labels';
import { Button } from '../../../primitives/button/button';
import { Text } from '../../../primitives/text/text';
import { Block } from '../../block/block';
import { Dashboard } from './dashboard';
import { dashboardPreviewStyles as styles } from './dashboard.preview.css';

export const nav: NavPath = 'Blocks/Dashboard';

const noop = () => undefined;

type EditableProps = { startEditing?: boolean; movable?: boolean };

// Holds the layout the way the app will: an ordered list it changes when the Dashboard asks.
function Editable({ startEditing = true, movable = true }: EditableProps): ReactElement {
  const { layout, setLayout, canUndo, undo, forget } = useDashboardLayout(defaultDashboard);
  const [editing, setEditing] = useState(startEditing);
  const [added, setAdded] = useState(0);

  const change = (id: string, next: Partial<DashboardPlacement>) =>
    setLayout(layout.map(block => (block.id === id ? { ...block, ...next } : block)));
  const move = (id: string, index: number) => {
    const moved = layout.find(block => block.id === id);
    if (moved) {
      const rest = layout.filter(block => block.id !== id);
      setLayout([...rest.slice(0, index), moved, ...rest.slice(index)]);
    }
  };

  return (
    <>
      <div className={styles.controls}>
        {editing ? (
          <>
            <Button size="sm" variant="ghost" disabled={!canUndo} onClick={undo}>
              {dashboardText.undo}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setLayout(defaultDashboard)}>
              {dashboardText.reset}
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setEditing(false);
                forget();
              }}
            >
              {dashboardText.done}
            </Button>
          </>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
            {dashboardText.edit}
          </Button>
        )}
      </div>
      <Dashboard
        labels={dashboardLabels}
        editing={editing}
        onMove={movable ? move : undefined}
        add={{
          label: dashboardText.add,
          onClick: () => {
            setAdded(added + 1);
            setLayout([
              ...layout,
              {
                id: `added-${added}`,
                name: `Added block ${added + 1}`,
                size: 's',
                variant: 'open',
                sizes: ['s', 'm', 'l', 'full'],
              },
            ]);
          },
        }}
        blocks={layout.map(block => ({
          id: block.id,
          name: block.name,
          size: block.size,
          variant: block.variant,
          content: (
            <Block
              label={block.name}
              variant={block.variant}
              menu={{
                hidden: !editing,
                label: blockLabels.more(block.name),
                items: dashboardBlockMenu(block, {
                  onSwap: noop,
                  onEditFilter: noop,
                  insightsHref: '#',
                  onSizeChange: size => change(block.id, { size }),
                  onVariantChange: variant => change(block.id, { variant }),
                  onRemove: () => setLayout(layout.filter(other => other.id !== block.id)),
                  canUndo,
                  onUndo: undo,
                }),
              }}
            >
              <Text variant="body-dense" tone="secondary">
                The {block.name} block goes here.
              </Text>
            </Block>
          ),
        }))}
      />
    </>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    movable: { type: 'boolean', default: true },
  }),
  render: values => (
    <div className={styles.page}>
      <Editable movable={values.movable} />
    </div>
  ),
});

/** Outside Edit layout the Dashboard is only the grid. */
export const NotEditing = createPreview(() => (
  <div className={styles.page}>
    <Editable startEditing={false} />
  </div>
));

/** In a narrow column the rows are two halves wide. */
export const Narrow = createPreview(() => (
  <div className={styles.page}>
    <div className={styles.narrow}>
      <Editable />
    </div>
  </div>
));
