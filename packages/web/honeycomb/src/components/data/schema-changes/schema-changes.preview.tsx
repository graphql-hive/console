import { createPreview, type NavPath } from 'react-foundry';
import { checkScenes, schemaChangesLabels } from '../../../fixtures/schema-checks';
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

const breaking = checkScenes.failed.groups[0]!;

/** Rows that open to what the change breaks. The first starts open, as on a failed check. */
export const Expandable = createPreview({
  render: () => (
    <div style={{ width: 967 }}>
      <SchemaChanges
        label={breaking.label}
        changes={breaking.changes.map(change =>
          change.details?.operations
            ? {
                ...change,
                details: {
                  ...change.details,
                  links: [
                    { children: 'See usage in Insights', href: '#' },
                    { children: 'Open in Schema', href: '#' },
                  ],
                },
              }
            : change,
        )}
        defaultOpen={breaking.open}
        labels={schemaChangesLabels}
      />
    </div>
  ),
});
