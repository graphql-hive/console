import { createPreview, type NavPath } from 'react-foundry';
import { BlockStage } from '../../../fixtures/block-states';
import { deprecatedFields, fieldColumns, unusedFields } from '../../../fixtures/tables';
import { Table } from './table';
import { blockPreviewStyles } from '../../blocks/block/block.preview.css';

export const nav: NavPath = 'Blocks/FieldsTable';

const field = (name: string) => `#/acme/storefront-api/production/schema/${name}`;

export const Unused = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <BlockStage label="Unused fields" size="l">
      <Table
        label="Unused fields"
        columns={fieldColumns('unused')}
        rows={unusedFields}
        rowKey={row => row.name}
        rowHref={row => field(row.name)}
      />
    </BlockStage>
  </div>
));

export const Deprecated = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      <BlockStage label="Deprecated fields" size="full">
        <Table
          label="Deprecated fields"
          columns={fieldColumns('deprecated')}
          rows={deprecatedFields}
          rowKey={row => row.name}
          rowHref={row => field(row.name)}
        />
      </BlockStage>
      <BlockStage label="Deprecated fields" size="l">
        <Table
          label="Deprecated fields"
          columns={fieldColumns('deprecated-l')}
          rows={deprecatedFields}
          rowKey={row => row.name}
          rowHref={row => field(row.name)}
        />
      </BlockStage>
    </div>
  </div>
));
