import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { clientVersions } from '../../../fixtures/operations';
import { Bars } from './bars';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Data/Bars';

export const Playground = createPreview({
  controls: defineControls({
    layout: { type: 'select', options: ['stacked', 'inline'], default: 'stacked' },
  }),
  render: ({ layout }) => (
    <div className={foundationsStyles.page}>
      <div className={layout === 'stacked' ? foundationsStyles.column : foundationsStyles.reading}>
        <Bars layout={layout} items={clientVersions} />
      </div>
    </div>
  ),
});

export const Stacked = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.column}>
      <Bars items={clientVersions} />
    </div>
  </div>
));

export const Inline = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.reading}>
      <Bars layout="inline" items={clientVersions} />
    </div>
  </div>
));

export const Squeezed = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <Bars items={clientVersions} />
      <Bars layout="inline" items={clientVersions} />
    </div>
  </div>
));
