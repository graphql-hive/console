export type LabPanelLabels = {
  /** The switch between the schema and the operations, for screen readers. */
  panel: string;
  schema: string;
  operations: string;
};

export const defaultLabPanelLabels: LabPanelLabels = {
  panel: 'Panel',
  schema: 'Schema',
  operations: 'Operations',
};
