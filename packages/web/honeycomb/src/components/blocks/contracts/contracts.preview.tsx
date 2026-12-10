import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { contractRows, contracts } from '../../../fixtures/contracts';
import { ContractsBlock } from './contracts-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/Contracts';

const states = ['list', 'empty', 'loading', 'error'] as const;

/** Figma's Contracts block. Every row's menu is the same here. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'list' },
    viewOnly: { type: 'boolean', default: false },
  }),
  render: ({ state, viewOnly }) => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <ContractsBlock
          state={state}
          contracts={contractRows.map(row => ({
            ...row,
            unreachable: row.removeUnreachable
              ? contracts.unreachable.removed
              : contracts.unreachable.kept,
            menu: [
              { label: contracts.menu.connect, onSelect: () => {} },
              ...(viewOnly
                ? []
                : [
                    { label: contracts.menu.edit, onSelect: () => {} },
                    { label: contracts.menu.delete, tone: 'danger' as const, onSelect: () => {} },
                  ]),
            ],
          }))}
          onCreate={viewOnly ? undefined : () => {}}
          onRetry={() => {}}
          labels={contracts.block}
        />
      </div>
    </div>
  ),
});
