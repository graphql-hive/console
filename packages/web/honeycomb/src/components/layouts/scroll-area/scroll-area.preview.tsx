import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ScrollArea } from '@graphql-hive/honeycomb-primitives';
import { operations } from '../../../fixtures/operations';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { scrollAreaPreviewStyles } from './scroll-area.preview.css';

export const nav: NavPath = 'Layouts/ScrollArea';

const lines = [...operations, ...operations, ...operations];

function Lines({ count, wide = false }: { count: number; wide?: boolean }) {
  return (
    <>
      {lines.slice(0, count).map((line, index) => (
        <div
          key={index}
          className={`${scrollAreaPreviewStyles.line} ${wide ? scrollAreaPreviewStyles.wideLine : ''}`}
        >
          {line.name}
        </div>
      ))}
    </>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    lines: { type: 'select', options: ['3', '12', '36'], default: '36' },
    maxHeight: { type: 'select', options: ['160', '240', '400'], default: '240' },
    wide: { type: 'boolean', default: false },
  }),
  render: ({ lines: count, maxHeight, wide }) => (
    <div className={foundationsStyles.page}>
      <div className={scrollAreaPreviewStyles.box}>
        <ScrollArea label="Operations" maxHeight={Number(maxHeight)}>
          <Lines count={Number(count)} wide={wide} />
        </ScrollArea>
      </div>
    </div>
  ),
});

export const FillsItsParent = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={`${scrollAreaPreviewStyles.box} ${scrollAreaPreviewStyles.fixed}`}>
      <ScrollArea label="Operations">
        <Lines count={36} />
      </ScrollArea>
    </div>
  </div>
));

export const BothWays = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={scrollAreaPreviewStyles.box}>
      <ScrollArea label="Operations" maxHeight={240}>
        <Lines count={36} wide />
      </ScrollArea>
    </div>
  </div>
));

export const NothingToScroll = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={scrollAreaPreviewStyles.box}>
      <ScrollArea label="Operations" maxHeight={240}>
        <Lines count={3} />
      </ScrollArea>
    </div>
  </div>
));
