import { useState } from 'react';
import { SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { useInstanceAttr } from '../../../state/instance-id';
import { OperationsList, type OperationsListProps } from '../operations-list/operations-list';
import { SchemaBrowser } from '../schema-browser/schema-browser';
import { SchemaTree } from '../schema-tree/schema-tree';
import { labPanelStyles } from './lab-panel.css';

export type LabPanelProps = {
  /**
   * How the schema is shown: `classic` is the field tree, `browse` goes one type at a time with
   * descriptions.
   */
  view?: 'classic' | 'browse';
  /** Browse only: fields cannot be added to the document. */
  readOnly?: boolean;
  /** The collections the Operations panel lists under the open document's operations. */
  operations?: Pick<OperationsListProps, 'collections' | 'collectionsReadOnly'>;
};

type Panel = 'schema' | 'operations';

/** The left panel: a switch between the schema and the operations, over the picked one. */
export const LabPanel = ({ view = 'classic', readOnly = false, operations }: LabPanelProps) => {
  const [panel, setPanel] = useState<Panel>('schema');
  const instanceAttr = useInstanceAttr();

  return (
    <div {...instanceAttr} className={labPanelStyles.container}>
      <div className={labPanelStyles.head}>
        <SegmentedControl
          size="sm"
          aria-label="Panel"
          value={panel}
          onValueChange={value => setPanel(value as Panel)}
          options={[
            { value: 'schema', label: 'Schema' },
            { value: 'operations', label: 'Operations' },
          ]}
        />
      </div>
      <div className={labPanelStyles.body}>
        {panel === 'operations' ? (
          <OperationsList {...operations} />
        ) : view === 'browse' ? (
          <SchemaBrowser readOnly={readOnly} />
        ) : (
          <SchemaTree readOnly={readOnly} />
        )}
      </div>
    </div>
  );
};
