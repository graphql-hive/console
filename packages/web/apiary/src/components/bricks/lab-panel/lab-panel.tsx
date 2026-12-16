import { useState } from 'react';
import { SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useInstanceAttr } from '../../../state/instance-id';
import { OperationsList } from '../operations-list/operations-list';
import { Pane, PaneHead } from '../pane/pane';
import { SchemaBrowser } from '../schema-browser/schema-browser';
import { SchemaTree } from '../schema-tree/schema-tree';
import type { LabPanelLabels } from './lab-panel.labels';
import { labPanelStyles } from './lab-panel.css';

export type LabPanelProps = {
  /**
   * How the schema is shown: `classic` is the field tree, `browse` goes one type at a time with
   * descriptions.
   */
  view?: 'classic' | 'browse';
  /** Strings for this placement, over the provider's. */
  labels?: Partial<LabPanelLabels>;
};

type Panel = 'schema' | 'operations';

/** The left panel: a switch between the schema and the operations, over the picked one. */
export const LabPanel = ({ view = 'classic', labels: own }: LabPanelProps) => {
  const labels = useLabels('labPanel', own);
  const [panel, setPanel] = useState<Panel>('schema');
  const instanceAttr = useInstanceAttr();

  return (
    <Pane {...instanceAttr} surface="raised" label={labels.region}>
      <PaneHead className={labPanelStyles.head}>
        <SegmentedControl
          size="sm"
          aria-label={labels.panel}
          value={panel}
          onValueChange={value => setPanel(value as Panel)}
          options={[
            { value: 'schema', label: labels.schema },
            { value: 'operations', label: labels.operations },
          ]}
        />
      </PaneHead>
      <div className={labPanelStyles.body}>
        {panel === 'operations' ? (
          <OperationsList />
        ) : view === 'browse' ? (
          <SchemaBrowser />
        ) : (
          <SchemaTree />
        )}
      </div>
    </Pane>
  );
};
