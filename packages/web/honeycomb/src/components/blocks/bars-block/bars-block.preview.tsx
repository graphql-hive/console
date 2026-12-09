import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { clientShares, clientVersionShares, versionShares } from '../../../fixtures/insights';
import { clientsBlockLabels, clientsGrouping, versionsBlockLabels } from '../../../fixtures/labels';
import type { BlockVariant } from '../block/block';
import { BarsBlock, type BarsBlockProps } from './bars-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/BarsBlock';

// Holds the grouping and the card style, as the app would.
function Clients({ state }: Pick<BarsBlockProps, 'state'>): ReactElement {
  const [group, setGroup] = useState('clients');
  const [style, setStyle] = useState<BlockVariant>('open');
  return (
    <BarsBlock
      state={state}
      items={group === 'versions' ? clientVersionShares : clientShares}
      grouping={{
        'aria-label': clientsGrouping.label,
        value: group,
        onValueChange: setGroup,
        options: clientsGrouping.options,
      }}
      link={{ href: '#clients', children: 'All 21 clients' }}
      labels={clientsBlockLabels}
      variant={style}
      onVariantChange={setStyle}
      onRetry={() => {}}
    />
  );
}

function Versions({ state }: Pick<BarsBlockProps, 'state'>): ReactElement {
  const [style, setStyle] = useState<BlockVariant>('open');
  return (
    <BarsBlock
      state={state}
      items={versionShares}
      count={6}
      labels={versionsBlockLabels}
      variant={style}
      onVariantChange={setStyle}
      onRetry={() => {}}
    />
  );
}

/** Figma's Block / Insights / Clients: the block with a grouping and a link to the whole list. */
export const Playground = createPreview({
  controls: defineControls({
    state: {
      type: 'radio',
      options: ['populated', 'loading', 'error', 'no-access', 'empty'],
      default: 'populated',
    },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.m}>
        <Clients state={values.state} />
      </div>
    </div>
  ),
});

/** Figma's Block / Insights / Versions: the block with a count and no grouping. */
export const WithCount = createPreview({
  controls: defineControls({
    state: {
      type: 'radio',
      options: ['populated', 'loading', 'error', 'no-access'],
      default: 'populated',
    },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.m}>
        <Versions state={values.state} />
      </div>
    </div>
  ),
});
