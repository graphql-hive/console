import { SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import type { LabPanelTab } from '../../../store';
import { OperationsList } from '../operations-list/operations-list';
import { Pane, PaneHead } from '../pane/pane';
import { SchemaBrowser } from '../schema-browser/schema-browser';
import { SchemaTree } from '../schema-tree/schema-tree';
import type { LabPanelLabels } from './lab-panel.labels';
import { labPanelStyles } from './lab-panel.css';

export type { LabPanelTab };

export type LabPanelProps = {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<LabPanelLabels>;
};

/**
 * The side panel: a switch between the schema to read, the builder's field tree and the
 * operations, over the picked one. The tab is the store's `panelTab`, so a host can open on any.
 */
export const LabPanel = ({ labels: own }: LabPanelProps) => {
  const labels = useLabels('labPanel', own);
  const { panelTab, setPanelTab } = useAppPick('panelTab', 'setPanelTab');
  const instanceAttr = useInstanceAttr();

  return (
    <Pane {...instanceAttr} surface="raised" label={labels.region}>
      <PaneHead kind="labPanel">
        <SegmentedControl
          size="sm"
          aria-label={labels.panel}
          value={panelTab}
          onValueChange={value => setPanelTab(value as LabPanelTab)}
          options={[
            { value: 'schema', label: labels.schema },
            { value: 'builder', label: labels.builder },
            { value: 'operations', label: labels.operations },
          ]}
        />
      </PaneHead>
      <div className={labPanelStyles.body}>
        {panelTab === 'operations' ? (
          <OperationsList />
        ) : panelTab === 'builder' ? (
          <SchemaTree />
        ) : (
          <SchemaBrowser />
        )}
      </div>
    </Pane>
  );
};
