import { SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import type { LabPanelTab } from '../../../store';
import type { LabNoSchema } from '../../panes/document-pane/document-pane';
import { OperationsList } from '../operations-list/operations-list';
import { Pane, PaneHead } from '../pane/pane';
import { SchemaBrowser } from '../schema-browser/schema-browser';
import { SchemaTree } from '../schema-tree/schema-tree';
import type { LabPanelLabels } from './lab-panel.labels';
import { labPanelStyles } from './lab-panel.css';

export type { LabPanelTab };

const ALL_TABS: readonly LabPanelTab[] = ['schema', 'builder', 'operations'];

export type LabPanelProps = {
  /** The tabs offered, all of them when left out. With one, the switch goes. */
  tabs?: readonly LabPanelTab[];
  /** What the Schema and Builder tabs say when there is no schema, in the host's words. */
  noSchema?: LabNoSchema;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<LabPanelLabels>;
};

/**
 * The side panel: a switch between the schema to read, the builder's field tree and the
 * operations, over the picked one. The tab is the store's `panelTab`, so a host can open on any.
 * A tab that isn't offered shows the first one that is.
 */
export const LabPanel = ({ tabs = ALL_TABS, noSchema, labels: own }: LabPanelProps) => {
  const labels = useLabels('labPanel', own);
  const { panelTab: storeTab, setPanelTab } = useAppPick('panelTab', 'setPanelTab');
  const offered = ALL_TABS.filter(tab => tabs.includes(tab));
  const panelTab = offered.includes(storeTab) ? storeTab : (offered[0] ?? storeTab);
  const instanceAttr = useInstanceAttr();

  return (
    <Pane {...instanceAttr} surface="raised" label={labels.region}>
      {offered.length > 1 ? (
        <PaneHead kind="labPanel">
          <SegmentedControl
            size="sm"
            aria-label={labels.panel}
            value={panelTab}
            onValueChange={value => setPanelTab(value as LabPanelTab)}
            options={offered.map(value => ({ value, label: labels[value] }))}
          />
        </PaneHead>
      ) : null}
      <div className={labPanelStyles.body}>
        {panelTab === 'operations' ? (
          <OperationsList />
        ) : panelTab === 'builder' ? (
          <SchemaTree noSchema={noSchema} />
        ) : (
          <SchemaBrowser noSchema={noSchema} />
        )}
      </div>
    </Pane>
  );
};
