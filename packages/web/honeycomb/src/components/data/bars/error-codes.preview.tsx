import { createPreview, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { errorCodeShares } from '../../../fixtures/insights';
import { Bars } from './bars';
import { blockPreviewStyles } from '../../blocks/block/block.preview.css';

export const nav: NavPath = 'Blocks/ErrorCodes';

export const Populated = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <BlockStage label="Error codes">
      <Bars items={errorCodeShares} />
    </BlockStage>
  </div>
));

export const States = createPreview(() => (
  <BlockStates
    label="Error codes"
    skeleton="list"
    layout="wrap"
    states={['loading', 'error', { kind: 'empty', text: 'No errors in this range.' }]}
  />
));
