export type LabPanelLabels = {
  /** Names the pane for assistive technology. */
  region: string;
  /** The switch between the schema and the operations, for screen readers. */
  panel: string;
  schema: string;
  operations: string;
};

export const defaultLabPanelLabels: LabPanelLabels = {
  region: 'Schema and operations',
  panel: 'Panel',
  schema: 'Schema',
  operations: 'Operations',
};
