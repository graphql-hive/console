import { useState, type ReactElement } from 'react';
import { Block } from '../components/blocks/block/block';
import { ChecksList } from '../components/blocks/checks-list/checks-list';
import { BlockEditor } from '../components/blocks/editing/block-editor/block-editor';
import { BlockPicker } from '../components/blocks/editing/block-picker/block-picker';
import type { DashboardSize } from '../components/blocks/editing/dashboard/dashboard';
import { Text } from '../components/primitives/text/text';
import { catalogueBlock, pickerGroups, sizeName, type CatalogueBlock } from './block-picker';
import { checkRows } from './checks';
import { blockEditorText as editorText, blockPickerText as pickerText } from './labels';
import { blockPickerPreviewStyles } from '../components/blocks/editing/block-picker/block-picker.preview.css';

const noop = () => undefined;

export type FixtureBlockPickerProps = {
  /** When swapping: the block that is replaced, the size of its slot and the row it is in. */
  swap?: { id: string; name: string; size: DashboardSize; row: number };
  onCancel?: () => void;
  onDone?: (block: CatalogueBlock, size: DashboardSize) => void;
};

/** Figma's Block picker on the block catalogue, for previews and screens. Not a component to ship. */
export function FixtureBlockPicker({
  swap,
  onCancel = noop,
  onDone = noop,
}: FixtureBlockPickerProps): ReactElement {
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
      title={swap ? pickerText.swapFor(swap.name) : pickerText.add}
      scope={{
        label: pickerText.scope,
        value: scope,
        onValueChange: setScope,
        options: pickerText.scopes,
      }}
      search={{
        label: pickerText.search,
        placeholder: pickerText.search,
        clearLabel: pickerText.clearSearch,
        value: query,
        onValueChange: setQuery,
      }}
      groups={groups}
      value={current}
      onValueChange={setChosen}
      empty={pickerText.empty}
      target={
        scoped
          ? {
              label: editorText.fields.target,
              text: target,
              picker: {
                label: editorText.targets,
                options: editorText.targetOptions,
                search: {
                  label: editorText.findTarget,
                  placeholder: editorText.findTarget,
                  clearLabel: editorText.clearSearch,
                },
                empty: editorText.noTarget,
                value: target,
                onValueChange: setTarget,
              },
            }
          : undefined
      }
      range={
        scoped
          ? {
              label: editorText.range,
              value: range,
              onValueChange: setRange,
              options: editorText.ranges,
            }
          : undefined
      }
      size={
        found && !swap && size
          ? {
              label: pickerText.size,
              value: size,
              onValueChange: next => setPicked(next as DashboardSize),
              options: found.block.sizes.map(value => ({ value, label: sizeName(value) })),
            }
          : undefined
      }
      nothingToSet={found ? pickerText.nothingToSet : undefined}
      previewLabel={found && size ? pickerText.preview(sizeName(size)) : undefined}
      preview={
        found && size ? (
          <div className={blockPickerPreviewStyles.width[size]}>
            <Block
              label={found.block.title}
              meta={scoped ? pickerText.lastRange[range] : undefined}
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
      note={
        found ? (swap ? pickerText.swapNote(swap.name, swap.row) : pickerText.addNote) : undefined
      }
      labels={swap ? pickerText.swapLabels : pickerText.addLabels}
      hints={swap ? pickerText.swapHints : pickerText.addHints}
      disabled={!found}
      onCancel={onCancel}
      onConfirm={() => (found && size ? onDone(found.block, size) : undefined)}
    />
  );
}

export type FixtureBlockEditorProps = {
  /** The block's title as the panel opens. */
  name?: string;
  /** Whether the block follows a saved filter as the panel opens. */
  filtered?: boolean;
  link?: boolean;
  onCancel?: () => void;
  onSaved?: (title: string) => void;
};

/** Figma's Block editor on fixture data, for previews and screens. Not a component to ship. */
export function FixtureBlockEditor({
  name = 'Checkout · p95 latency',
  filtered = true,
  link = true,
  onCancel = noop,
  onSaved = noop,
}: FixtureBlockEditorProps): ReactElement {
  const [title, setTitle] = useState(name);
  const [target, setTarget] = useState('acme / production');
  const [saved, setSaved] = useState('Checkout');
  const [range, setRange] = useState('7d');
  const [filter, setFilter] = useState(filtered);

  return (
    <BlockEditor
      title={editorText.title}
      subtitle={editorText.subtitle}
      fields={[
        {
          id: 'title',
          label: editorText.fields.title,
          value: title,
          onValueChange: setTitle,
          error: title.trim() === '' ? editorText.titleMissing : undefined,
        },
      ]}
      target={{
        label: editorText.fields.target,
        text: target,
        picker: {
          label: editorText.targets,
          options: editorText.targetOptions,
          search: {
            label: editorText.findTarget,
            placeholder: editorText.findTarget,
            clearLabel: editorText.clearSearch,
          },
          empty: editorText.noTarget,
          value: target,
          onValueChange: setTarget,
        },
      }}
      range={{
        label: editorText.range,
        value: range,
        onValueChange: setRange,
        options: editorText.ranges,
      }}
      filter={{
        label: editorText.filter,
        on: filter,
        onChange: setFilter,
        saved: filter
          ? {
              title: saved,
              subtitle: editorText.savedOn(target, 3),
              picker: {
                label: editorText.savedFilters,
                empty: editorText.noSavedFilters,
                items: editorText.savedFilterNames.map(name => ({
                  id: name,
                  name,
                  current: name === saved,
                  onSelect: () => setSaved(name),
                })),
              },
            }
          : undefined,
        hint: filter ? editorText.savedHint : undefined,
      }}
      link={link ? { label: editorText.openInInsights, href: '#' } : undefined}
      labels={editorText.labels}
      disabled={title.trim() === ''}
      onCancel={onCancel}
      onSubmit={() => onSaved(title.trim())}
    />
  );
}
