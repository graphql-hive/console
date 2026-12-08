import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Block } from '../block/block';
import { Button } from '../button/button';
import { ChecksList } from '../checks-list/checks-list';
import type { DashboardSize } from '../dashboard/dashboard';
import { catalogueBlock, pickerGroups, sizeName } from '../fixtures/block-picker';
import { checkRows } from '../fixtures/checks';
import { blockEditorText, blockPickerText as text } from '../fixtures/labels';
import { Popover } from '../popover/popover';
import { Text } from '../text/text';
import { BlockPicker } from './block-picker';
import { blockPickerPreviewStyles as styles } from './block-picker.preview.css';

export const nav: NavPath = 'Floating/BlockPicker';

const noop = () => undefined;

type PickerProps = {
  mode?: 'add' | 'swap';
  onCancel?: () => void;
  onDone?: (block: string) => void;
};

// Figma's Block picker. Swapping replaces the Exports block, which sits in an S slot in row 4.
function Picker({ mode = 'add', onCancel = noop, onDone = noop }: PickerProps): ReactElement {
  const swap = mode === 'swap' ? ({ id: 'exports', size: 's' } as const) : undefined;
  const [scope, setScope] = useState('all');
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<string | undefined>(swap ? 'tokens' : 'checks');
  const [target, setTarget] = useState('storefront-api / staging');
  const [range, setRange] = useState('7d');
  const [picked, setPicked] = useState<DashboardSize>('m');

  const groups = pickerGroups({ scope, query, swap });
  // The highlight stays on the chosen block while it is in the list, and else takes the first one.
  const choices = groups.flatMap(group => group.items).filter(item => !item.disabled);
  const current = (choices.find(item => item.id === chosen) ?? choices[0])?.id;
  const found = catalogueBlock(current);
  const size = swap?.size ?? (found?.block.sizes.includes(picked) ? picked : found?.block.sizes[0]);
  const scoped = found?.group.scoped ?? false;

  return (
    <BlockPicker
      title={swap ? text.swapFor('Exports') : text.add}
      scope={{ label: text.scope, value: scope, onValueChange: setScope, options: text.scopes }}
      search={{
        label: text.search,
        placeholder: text.search,
        clearLabel: text.clearSearch,
        value: query,
        onValueChange: setQuery,
      }}
      groups={groups}
      value={current}
      onValueChange={setChosen}
      empty={text.empty}
      target={
        scoped
          ? {
              label: blockEditorText.fields.target,
              text: target,
              picker: {
                label: blockEditorText.targets,
                options: blockEditorText.targetOptions,
                search: {
                  label: blockEditorText.findTarget,
                  placeholder: blockEditorText.findTarget,
                  clearLabel: blockEditorText.clearSearch,
                },
                empty: blockEditorText.noTarget,
                value: target,
                onValueChange: setTarget,
              },
            }
          : undefined
      }
      range={
        scoped
          ? {
              label: blockEditorText.range,
              value: range,
              onValueChange: setRange,
              options: blockEditorText.ranges,
            }
          : undefined
      }
      size={
        found && !swap && size
          ? {
              label: text.size,
              value: size,
              onValueChange: next => setPicked(next as DashboardSize),
              options: found.block.sizes.map(value => ({ value, label: sizeName(value) })),
            }
          : undefined
      }
      nothingToSet={found ? text.nothingToSet : undefined}
      previewLabel={found && size ? text.preview(sizeName(size)) : undefined}
      preview={
        found && size ? (
          <div className={styles.width[size]}>
            <Block
              label={found.block.title}
              meta={scoped ? text.lastRange[range] : undefined}
              subLine={scoped ? target : undefined}
            >
              {found.block.id === 'checks' ? (
                <ChecksList items={checkRows} />
              ) : (
                <Text variant="body-dense" tone="secondary">
                  The {found.block.title} block goes here.
                </Text>
              )}
            </Block>
          </div>
        ) : undefined
      }
      note={found ? (swap ? text.swapNote('Exports', 4) : text.addNote) : undefined}
      labels={swap ? text.swapLabels : text.addLabels}
      hints={swap ? text.swapHints : text.addHints}
      disabled={!found}
      onCancel={onCancel}
      onConfirm={() => (found ? onDone(found.block.title) : undefined)}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    mode: { type: 'radio', options: ['add', 'swap'], default: 'add' },
  }),
  render: values => (
    <div className={styles.page}>
      <div className={styles.surface}>
        <Picker key={values.mode} mode={values.mode} />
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
      <Picker
        onCancel={() => setOpen(false)}
        onDone={block => {
          setAdded(block);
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
      <Picker />
    </div>
  </div>
));
