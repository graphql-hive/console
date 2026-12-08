import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { FixtureBlockPicker } from '../../../../fixtures/dashboard-panels';
import { blockPickerText as text } from '../../../../fixtures/labels';
import { Popover } from '../../../floating/popover/popover';
import { Button } from '../../../primitives/button/button';
import { blockPickerPreviewStyles as styles } from './block-picker.preview.css';

export const nav: NavPath = 'Blocks/BlockPicker';

// Swapping replaces the Exports block, which sits in an S slot in row 4.
const swapExports = { id: 'exports', name: 'Exports', size: 's', row: 4 } as const;

export const Playground = createPreview({
  controls: defineControls({
    mode: { type: 'radio', options: ['add', 'swap'], default: 'add' },
  }),
  render: values => (
    <div className={styles.page}>
      <div className={styles.surface}>
        <FixtureBlockPicker
          key={values.mode}
          swap={values.mode === 'swap' ? swapExports : undefined}
        />
      </div>
    </div>
  ),
});

function Opened(): ReactElement {
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<string>();
  return (
    <Popover
      kind="panel"
      label={text.add}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="secondary" icon="plus">
          {added ? `Add block (added ${added})` : 'Add block'}
        </Button>
      }
    >
      <FixtureBlockPicker
        onCancel={() => setOpen(false)}
        onDone={block => {
          setAdded(block.title);
          setOpen(false);
        }}
      />
    </Popover>
  );
}

/** Opened from a button, as the dashboard opens it from Add block. */
export const InAPopover = createPreview(() => (
  <div className={styles.page}>
    <Opened />
  </div>
));

/** In a narrow window the list goes over the side. */
export const Narrow = createPreview(() => (
  <div className={styles.page}>
    <div className={styles.narrow}>
      <FixtureBlockPicker />
    </div>
  </div>
));
