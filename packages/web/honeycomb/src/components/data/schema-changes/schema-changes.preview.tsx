import { createPreview, type NavPath } from 'react-foundry';
import { upgradeReport } from '../../../fixtures/upgrade-report';
import { SchemaChanges } from './schema-changes';

export const nav: NavPath = 'Data/SchemaChanges';

const text = upgradeReport.contractChanges;

/** Figma's SchemaChangeRow, collapsed. */
export const Playground = createPreview({
  render: () => (
    <div style={{ width: 831 }}>
      <SchemaChanges label={text.title} changes={text.changes} />
    </div>
  ),
});
