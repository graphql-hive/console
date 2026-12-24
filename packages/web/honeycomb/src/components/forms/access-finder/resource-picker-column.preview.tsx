import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { resourcePickerLabels } from '../../../fixtures/labels';
import { ResourcePickerColumn } from './resource-picker-column';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { resourcePickerPreviewStyles } from './resource-picker-column.preview.css';

export const nav: NavPath = 'Forms/ResourcePickerColumn';

const subgraphs = ['users', 'products', 'reviews', 'inventory'];
const NAME = /^[a-z0-9-]{1,64}$/;

/** A target's subgraphs: tick some, tick all, or add one that isn't published yet. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: ['list', 'message', 'loading', 'error'], default: 'list' },
    addByName: { type: 'boolean', default: true },
    sectionBelow: { type: 'boolean', default: false },
  }),
  render: values => {
    const [names, setNames] = useState(subgraphs);
    const [ticked, setTicked] = useState<readonly string[]>(['users', 'products']);
    const [all, setAll] = useState(false);
    const [name, setName] = useState('');
    const [error, setError] = useState(false);
    return (
      <div className={foundationsStyles.page}>
        <div className={resourcePickerPreviewStyles.frame}>
          <ResourcePickerColumn
            state={values.state}
            title="Subgraphs"
            count={all ? 'All' : `${ticked.length} of ${names.length}`}
            all={{
              label: 'All subgraphs, and any published later',
              checked: all,
              onCheckedChange: setAll,
            }}
            rows={names.map(id => ({ id, label: id, checked: ticked.includes(id) }))}
            onRowChoose={id =>
              setTicked(
                ticked.includes(id) ? ticked.filter(other => other !== id) : [...ticked, id],
              )
            }
            message={
              values.state === 'error'
                ? 'Couldn’t load the subgraphs of production.'
                : 'No subgraph in production matches “checkout”.'
            }
            onRetry={() => undefined}
            addByName={
              values.addByName
                ? {
                    label: 'Add a subgraph by name',
                    placeholder: 'Add by name',
                    value: name,
                    onValueChange: next => {
                      setName(next);
                      setError(false);
                    },
                    onAdd: () => {
                      if (!NAME.test(name)) {
                        setError(true);
                      } else if (!names.includes(name)) {
                        setNames([...names, name]);
                        setTicked([...ticked, name]);
                        setName('');
                      }
                    },
                    error: error ? 'Use a–z, 0–9 and hyphens.' : undefined,
                  }
                : undefined
            }
            sectionBelow={
              values.sectionBelow ? { label: 'Apps · 2', onOpen: () => undefined } : undefined
            }
            labels={resourcePickerLabels}
          />
        </div>
      </div>
    );
  },
});

/** A project's targets: the first row covers the whole project, the others open a target. */
export const RowsThatOpen = createPreview(() => {
  const [all, setAll] = useState(false);
  const [opened, setOpened] = useState('');
  return (
    <div className={foundationsStyles.page}>
      <div className={resourcePickerPreviewStyles.frame}>
        <ResourcePickerColumn
          title="Targets"
          all={{
            label: 'All targets, and any created later',
            checked: all,
            onCheckedChange: setAll,
          }}
          rows={['production', 'staging', 'preview'].map(id => ({ id, label: id, opens: true }))}
          onRowChoose={setOpened}
          labels={resourcePickerLabels}
        />
      </div>
      <p>{opened ? `Opened ${opened}` : null}</p>
    </div>
  );
});

/** A project with hundreds of subgraphs, one with a name too long for its row. */
export const LongList = createPreview(() => {
  const [ticked, setTicked] = useState<readonly string[]>([]);
  const rows = [
    'payments-ledger-reconciliation-service-for-the-european-region',
    ...Array.from({ length: 60 }, (_, index) => `subgraph-${index + 1}`),
  ];
  return (
    <div className={foundationsStyles.page}>
      <div className={resourcePickerPreviewStyles.frame}>
        <ResourcePickerColumn
          title="Subgraphs"
          count={`${ticked.length} of ${rows.length}`}
          rows={rows.map(id => ({ id, label: id, checked: ticked.includes(id) }))}
          onRowChoose={id =>
            setTicked(ticked.includes(id) ? ticked.filter(other => other !== id) : [...ticked, id])
          }
          labels={resourcePickerLabels}
        />
      </div>
    </div>
  );
});
