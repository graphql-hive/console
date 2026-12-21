export type LabPanelLabels = {
  /** Names the pane for assistive technology. */
  region: string;
  /** The switch between the schema, the builder and the operations, for screen readers. */
  panel: string;
  schema: string;
  /** The field tree, where fields are ticked to build the operation. */
  builder: string;
  operations: string;
};

export const defaultLabPanelLabels: LabPanelLabels = {
  region: 'Schema, builder, and operations',
  panel: 'Panel',
  schema: 'Schema',
  builder: 'Builder',
  operations: 'Operations',
};
