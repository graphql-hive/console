import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '../button/button';
import { blockEditorText as text } from '../fixtures/labels';
import { Popover } from '../popover/popover';
import { Text } from '../text/text';
import { BlockEditor } from './block-editor';
import { filterPanelPreviewStyles } from '../filter-panel/filter-panel.preview.css';

export const nav: NavPath = 'Floating/BlockEditor';

const noop = () => undefined;

type EditorProps = {
  start?: string;
  link?: boolean;
  onCancel?: () => void;
  onSaved?: () => void;
};

// Figma's Block editor, for the Checkout latency block.
function Editor({
  start = 'saved',
  link = true,
  onCancel = noop,
  onSaved = noop,
}: EditorProps): ReactElement {
  const [title, setTitle] = useState('Checkout · p95 latency');
  const [target, setTarget] = useState('acme / production');
  const [saved, setSaved] = useState('Checkout');
  const [range, setRange] = useState('7d');
  const [filter, setFilter] = useState(start);

  return (
    <BlockEditor
      title={text.title}
      subtitle={text.subtitle}
      fields={[
        {
          id: 'title',
          label: text.fields.title,
          value: title,
          onValueChange: setTitle,
          error: title.trim() === '' ? text.titleMissing : undefined,
        },
      ]}
      target={{
        label: text.fields.target,
        text: target,
        picker: {
          label: text.targets,
          options: text.targetOptions,
          search: {
            label: text.findTarget,
            placeholder: text.findTarget,
            clearLabel: text.clearSearch,
          },
          empty: text.noTarget,
          value: target,
          onValueChange: setTarget,
        },
      }}
      range={{ label: text.range, value: range, onValueChange: setRange, options: text.ranges }}
      filter={{
        label: text.filter,
        value: filter,
        onValueChange: setFilter,
        options: text.filters,
        saved:
          filter === 'saved'
            ? {
                title: saved,
                subtitle: text.savedOn(target, 3),
                picker: {
                  label: text.savedFilters,
                  empty: text.noSavedFilters,
                  items: text.savedFilterNames.map(name => ({
                    id: name,
                    name,
                    current: name === saved,
                    onSelect: () => setSaved(name),
                  })),
                },
              }
            : undefined,
        custom:
          filter === 'custom' ? (
            <Text variant="body-dense" tone="secondary">
              The block’s own Filters row goes here.
            </Text>
          ) : undefined,
        hint: filter === 'saved' ? text.savedHint : undefined,
      }}
      link={link ? { label: text.openInInsights, href: '#' } : undefined}
      labels={text.labels}
      disabled={title.trim() === ''}
      onCancel={onCancel}
      onSubmit={onSaved}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    filter: { type: 'radio', options: text.filters.map(option => option.value), default: 'saved' },
    link: { type: 'boolean', default: true },
  }),
  render: values => (
    <div className={filterPanelPreviewStyles.page}>
      <div className={filterPanelPreviewStyles.surface}>
        <Editor key={values.filter} start={values.filter} link={values.link} />
      </div>
    </div>
  ),
});

function Opened(): ReactElement {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(0);
  return (
    <Popover
      kind="panel"
      label={text.title}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="secondary" icon="funnel-simple">
          {saved ? `Edit filter and range (saved ${saved})` : 'Edit filter and range'}
        </Button>
      }
    >
      <Editor
        onCancel={() => setOpen(false)}
        onSaved={() => {
          setSaved(saved + 1);
          setOpen(false);
        }}
      />
    </Popover>
  );
}

/** Opened from a button, as the dashboard opens it from a block's menu. */
export const InAPopover = createPreview(() => (
  <div className={filterPanelPreviewStyles.page}>
    <Opened />
  </div>
));
