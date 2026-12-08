import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { CodeLabel } from '@graphql-hive/honeycomb-primitives';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { dataPreviewStyles } from '../stat/stat.preview.css';

export const nav: NavPath = 'Data/CodeLabel';

export const Playground = createPreview({
  controls: defineControls({
    label: { type: 'text', default: 'products' },
    tone: {
      type: 'select',
      options: ['neutral', 'warning', 'danger', 'success', 'info'],
      default: 'neutral',
    },
    icon: { type: 'boolean', default: true },
    dot: { type: 'boolean', default: false },
    truncate: { type: 'boolean', default: false },
  }),
  render: ({ label, tone, icon, dot, truncate }) => (
    <div className={foundationsStyles.page}>
      <CodeLabel tone={tone} icon={icon ? 'package' : undefined} dot={dot} truncate={truncate}>
        {label}
      </CodeLabel>
    </div>
  ),
});

export const Tones = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={dataPreviewStyles.rows}>
      <div className={dataPreviewStyles.row}>
        <CodeLabel icon="package">products</CodeLabel>
        <CodeLabel tone="warning" dot={false}>
          deprecated
        </CodeLabel>
        <CodeLabel tone="danger">still called</CodeLabel>
        <CodeLabel tone="success">safe to remove</CodeLabel>
        <CodeLabel tone="info">under threshold</CodeLabel>
      </div>
      <div className={dataPreviewStyles.row}>
        <CodeLabel tone="warning" dot={false} pair={{ tone: 'danger', label: 'still called' }}>
          deprecated
        </CodeLabel>
        <CodeLabel tone="warning" dot={false} pair={{ tone: 'success', label: 'safe to remove' }}>
          deprecated
        </CodeLabel>
        <CodeLabel tone="warning" dot={false} pair={{ tone: 'info', label: 'under threshold' }}>
          deprecated
        </CodeLabel>
      </div>
      <div className={dataPreviewStyles.row}>
        <CodeLabel truncate>a-subgraph-name-that-is-far-too-long</CodeLabel>
        <CodeLabel truncate pair={{ label: 'a-metadata-value-that-is-too-long' }}>
          a-metadata-key-that-is-too-long
        </CodeLabel>
      </div>
    </div>
  </div>
));
