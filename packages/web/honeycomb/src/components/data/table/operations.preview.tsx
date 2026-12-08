import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { insightsOperations } from '../../../fixtures/insights';
import { clearLabel } from '../../../fixtures/labels';
import {
  affectedOperationColumns,
  fieldOperationColumns,
  fieldOperations,
  operationColumns,
  operationKey,
  type OperationsSize,
} from '../../../fixtures/tables';
import { BlockMessage } from '../../blocks/block-message/block-message';
import { SearchField } from '../../primitives/search-field/search-field';
import { Table } from './table';
import { blockPreviewStyles } from '../../blocks/block/block.preview.css';
import { tablePreviewStyles } from './table.preview.css';

export const nav: NavPath = 'Blocks/Operations';

const sizes: OperationsSize[] = ['full', 'l', 'm'];

type TargetProps = { size: OperationsSize; rows?: number; filter?: string };

function TargetOperations({ size, rows = 8, filter = '' }: TargetProps) {
  const matching = insightsOperations.filter(row =>
    row.name.toLowerCase().includes(filter.toLowerCase()),
  );
  return (
    <Table
      label="Operations"
      density="comfortable"
      columns={operationColumns(size)}
      rows={matching.slice(0, rows)}
      rowKey={operationKey}
      rowHref={row => `#${operationKey(row)}`}
      sort={{ key: 'requests', direction: 'desc' }}
      onSortChange={() => undefined}
      empty={{ message: 'No operation matches.' }}
      footer={{
        text: `Showing ${Math.min(rows, matching.length)} of ${matching.length}`,
        action:
          matching.length > rows ? { label: 'Show 25 more', onClick: () => undefined } : undefined,
      }}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    size: { type: 'radio', options: sizes, default: 'full' },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'tray' },
  }),
  render: ({ size, variant }) => (
    <div className={blockPreviewStyles.page}>
      <BlockStage label="Operations" size={size} variant={variant}>
        <TargetOperations size={size} />
      </BlockStage>
    </div>
  ),
});

export const Sizes = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {sizes.map(size => (
        <BlockStage key={size} label="Operations" size={size}>
          <TargetOperations size={size} />
        </BlockStage>
      ))}
    </div>
  </div>
));

function PageOperations() {
  const [filter, setFilter] = useState('');
  return (
    <BlockStage label="Operations" size="full" variant="open">
      <div className={tablePreviewStyles.search}>
        <SearchField
          variant="inset"
          label="Find an operation"
          placeholder="Find an operation"
          clearLabel={clearLabel}
          value={filter}
          onValueChange={setFilter}
        />
      </div>
      <TargetOperations size="full" rows={25} filter={filter} />
    </BlockStage>
  );
}

export const Page = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <PageOperations />
  </div>
));

function FieldOperations({ endpoint = true }: { endpoint?: boolean }) {
  return (
    <Table
      label="Operations that use this field"
      columns={fieldOperationColumns(endpoint)}
      rows={fieldOperations}
      rowKey={row => row.hash}
      rowHref={row => `#${row.hash}`}
    />
  );
}

export const Field = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      <div className={tablePreviewStyles.field}>
        <FieldOperations />
      </div>
      <div className={tablePreviewStyles.field}>
        <BlockMessage
          kind="empty"
          size="s"
          action={{ label: 'Open settings', href: '#/acme/storefront-api/production/settings' }}
        >
          Add a GraphQL endpoint to this target to run operations from here.
        </BlockMessage>
        <FieldOperations endpoint={false} />
      </div>
    </div>
  </div>
));

export const Affected = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={tablePreviewStyles.affected}>
      <Table
        label="Operations this change would break"
        columns={affectedOperationColumns}
        rows={fieldOperations}
        rowKey={row => row.hash}
        rowHref={row => `#${row.hash}`}
      />
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label="Operations"
    size="full"
    states={[
      'loading',
      'error',
      {
        kind: 'empty',
        icon: false,
        text: 'No operations matched this filter in the last 7 days.',
        action: 'Edit filter and range',
      },
      {
        kind: 'empty',
        icon: false,
        text: 'No operations yet. They show here once this target reports usage.',
        action: 'Set up usage reporting',
      },
    ]}
  />
));
