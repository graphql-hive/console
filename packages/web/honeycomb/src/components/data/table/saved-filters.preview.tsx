import { createPreview, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { SavedFilters } from '../../../fixtures/saved-filters-table';
import { savedFilterRowsEdge } from '../../../fixtures/tables';
import { blockPreviewStyles } from '../../blocks/block/block.preview.css';

export const nav: NavPath = 'Blocks/SavedFilters';

export const Populated = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <BlockStage label="Saved filters" size="full" variant="open">
      <SavedFilters />
    </BlockStage>
  </div>
));

export const FilterOpen = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <BlockStage label="Saved filters" size="full" variant="open">
      <SavedFilters open="checkout" />
    </BlockStage>
  </div>
));

export const States = createPreview(() => (
  <BlockStates label="Saved filters" size="full" states={['error']}>
    <BlockStage label="Saved filters" size="full" variant="open">
      <SavedFilters loading />
    </BlockStage>
    <BlockStage label="Saved filters" size="full" variant="open">
      <SavedFilters rows={[]} />
    </BlockStage>
  </BlockStates>
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      <BlockStage label="Saved filters" size="full" variant="open">
        <SavedFilters rows={savedFilterRowsEdge} open="long" />
      </BlockStage>
      <BlockStage label="Saved filters" size="l" variant="open">
        <SavedFilters rows={savedFilterRowsEdge} />
      </BlockStage>
    </div>
  </div>
));
