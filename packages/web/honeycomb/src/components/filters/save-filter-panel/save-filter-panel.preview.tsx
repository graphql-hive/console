import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { insightsFilters, mySavedFilters, visibilityOptions } from '../../../fixtures/filters';
import { filterRowLabels, saveFilterLabels } from '../../../fixtures/labels';
import { FilterRow } from '../filter-row/filter-row';
import { SaveFilterPanel } from './save-filter-panel';
import { filterPanelPreviewStyles } from '../filter-panel/filter-panel.preview.css';

export const nav: NavPath = 'Filters/SaveFilterPanel';

const noop = () => {};
const { save, update } = saveFilterLabels;

type SaveProps = {
  start?: string;
  canShare?: boolean;
  onCancel?: () => void;
  onSaved?: (name: string) => void;
};

function Save({ start = '', canShare = true, onCancel = noop, onSaved }: SaveProps): ReactElement {
  const [name, setName] = useState(start);
  const [visibility, setVisibility] = useState('private');
  const taken = mySavedFilters.some(entry => entry.name === name.trim()) && onSaved !== undefined;

  return (
    <SaveFilterPanel
      kind="save"
      {...save}
      name={{
        label: saveFilterLabels.name,
        value: name,
        onValueChange: setName,
        error: taken ? saveFilterLabels.nameTaken : undefined,
      }}
      visibility={
        canShare
          ? {
              label: saveFilterLabels.visibility,
              value: visibility,
              onValueChange: setVisibility,
              options: visibilityOptions,
            }
          : undefined
      }
      disabled={name.trim() === '' || taken}
      onCancel={onCancel}
      onSubmit={() => onSaved?.(name.trim())}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    kind: { type: 'select', options: ['save', 'update'], default: 'save' },
    canShare: { type: 'boolean', default: true },
  }),
  render: ({ kind, canShare }) => (
    <div className={filterPanelPreviewStyles.page}>
      <div className={filterPanelPreviewStyles.surface}>
        {kind === 'save' ? (
          <Save key={String(canShare)} start="Mobile, last 7 days" canShare={canShare} />
        ) : (
          <SaveFilterPanel
            kind="update"
            title={update.title('Mobile, last 7 days')}
            description={update.description}
            labels={update.labels}
            onCancel={noop}
            onSubmit={noop}
          />
        )}
      </div>
    </div>
  ),
});

export const Kinds = createPreview(() => (
  <div className={filterPanelPreviewStyles.page}>
    <div className={filterPanelPreviewStyles.surface}>
      <Save start="Mobile, last 7 days" />
    </div>
    <div className={filterPanelPreviewStyles.surface}>
      <Save start="Mobile, last 7 days" canShare={false} />
    </div>
    <div className={filterPanelPreviewStyles.surface}>
      <SaveFilterPanel
        kind="update"
        title={update.title('Mobile, last 7 days')}
        description={update.description}
        labels={update.labels}
        onCancel={noop}
        onSubmit={noop}
      />
    </div>
  </div>
));

/** An empty name, a name that is taken, and a long name in the update question. */
export const EdgeContent = createPreview(() => (
  <div className={filterPanelPreviewStyles.page}>
    <div className={filterPanelPreviewStyles.surface}>
      <Save />
    </div>
    <div className={filterPanelPreviewStyles.surface}>
      <Save start="Checkout operations" onSaved={noop} />
    </div>
    <div className={filterPanelPreviewStyles.surface}>
      <SaveFilterPanel
        kind="update"
        title={update.title('Deprecated fields still in use by the mobile clients')}
        description={update.description}
        labels={update.labels}
        disabled
        onCancel={noop}
        onSubmit={noop}
      />
    </div>
  </div>
));

function Row(): ReactElement {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<string>();
  const [changed, setChanged] = useState(false);
  const [removed, setRemoved] = useState<string[]>([]);
  const filters = insightsFilters.filter(chip => !removed.includes(chip.id));

  return (
    <FilterRow
      labels={filterRowLabels}
      count={saved === undefined ? filters.length : undefined}
      saved={
        saved === undefined
          ? undefined
          : {
              name: saved,
              onRemove: () => {
                setSaved(undefined);
                setChanged(false);
              },
            }
      }
      filters={filters.map(chip => ({
        ...chip,
        onRemove: () => {
          setRemoved([...removed, chip.id]);
          setChanged(saved !== undefined);
        },
      }))}
      action={
        saved !== undefined && !changed
          ? undefined
          : {
              label: saved === undefined ? saveFilterLabels.action : saveFilterLabels.updateAction,
              panel: {
                open,
                onOpenChange: setOpen,
                content:
                  saved === undefined ? (
                    <Save
                      onCancel={() => setOpen(false)}
                      onSaved={name => {
                        setSaved(name);
                        setOpen(false);
                      }}
                    />
                  ) : (
                    <SaveFilterPanel
                      kind="update"
                      title={update.title(saved)}
                      description={update.description}
                      labels={update.labels}
                      onCancel={() => setOpen(false)}
                      onSubmit={() => {
                        setChanged(false);
                        setOpen(false);
                      }}
                    />
                  ),
              },
            }
      }
    />
  );
}

/** Save the filters under a name, then remove a chip: the button becomes Update. */
export const InARow = createPreview(() => (
  <div className={filterPanelPreviewStyles.page}>
    <Row />
  </div>
));
