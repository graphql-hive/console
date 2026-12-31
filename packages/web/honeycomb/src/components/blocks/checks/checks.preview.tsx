import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  check,
  checkRows,
  checks,
  checksBlockLabels,
  checkScenes,
} from '../../../fixtures/schema-checks';
import { CheckApproval } from './check-approval';
import { ChecksBlock } from './checks-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/Checks';

const listStates = ['list', 'nothing matches', 'loading', 'error'] as const;

function List({
  state,
  monolith,
}: {
  state: (typeof listStates)[number];
  monolith: boolean;
}): ReactElement {
  const [result, setResult] = useState('all');
  const rows = checkRows.filter(row => result === 'all' || row.result.label === 'Failed');
  return (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <ChecksBlock
          state={state === 'nothing matches' ? 'list' : state}
          checks={state === 'nothing matches' ? [] : rows.map(row => ({ ...row, href: '#' }))}
          quickFilter={{
            label: checks.filters.result,
            value: result,
            onValueChange: setResult,
            options: checks.filters.results,
          }}
          showing={checks.showing.latest(rows.length)}
          onLoadMore={() => {}}
          empty={{
            message: checks.nothingMatches.message,
            action: { label: checks.nothingMatches.action, onClick: () => {} },
          }}
          onRetry={() => {}}
          labels={checksBlockLabels(monolith)}
        />
      </div>
    </div>
  );
}

/** Figma's Checks block. Its Filter row is the screen's to pass, so it is left out here. */
export const Checks = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: listStates, default: 'list' },
    monolith: { type: 'boolean', default: false },
  }),
  render: values => <List {...values} />,
});

/** Figma's Approval block, at the width it has beside the aside. */
export const Approval = createPreview({
  controls: defineControls({
    comment: { type: 'boolean', default: true },
  }),
  render: ({ comment }) => (
    <div className={blockPreviewStyles.page}>
      <div style={{ width: 967 }}>
        <CheckApproval
          comment={comment ? checkScenes.approved.approval.comment : undefined}
          by={checkScenes.approved.approval.by}
          labels={{ title: check.approval }}
        />
      </div>
    </div>
  ),
});
