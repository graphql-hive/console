import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { FixtureBlockEditor } from '../../../../fixtures/dashboard-panels';
import { blockEditorText as text } from '../../../../fixtures/labels';
import { Popover } from '../../../floating/popover/popover';
import { Button } from '../../../primitives/button/button';
import { filterPanelPreviewStyles } from '../../../filters/filter-panel/filter-panel.preview.css';

export const nav: NavPath = 'Blocks/BlockEditor';

export const Playground = createPreview({
  controls: defineControls({
    savedFilter: { type: 'boolean', default: true },
    link: { type: 'boolean', default: true },
  }),
  render: values => (
    <div className={filterPanelPreviewStyles.page}>
      <div className={filterPanelPreviewStyles.surface}>
        <FixtureBlockEditor
          key={String(values.savedFilter)}
          filtered={values.savedFilter}
          link={values.link}
        />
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
      <FixtureBlockEditor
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
