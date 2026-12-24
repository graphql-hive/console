import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import {
  statGroups,
  statsEdge,
  statsFive,
  statsNoData,
  statsNoUsage,
  statsWithTrends,
} from '../../../fixtures/stats';
import { BlockMessage } from '../block-message/block-message';
import { StatGroup, type StatGroupProps } from './stat-group';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/StatGroup';

type Layout = NonNullable<StatGroupProps['layout']>;
const layouts: Layout[] = ['row', 'grid'];
const size = { row: 'm', grid: 's' } as const;

export const Playground = createPreview({
  controls: defineControls({
    layout: { type: 'radio', options: layouts, default: 'row' },
    preset: { type: 'select', options: Object.keys(statGroups), default: 'traffic' },
    sparklines: { type: 'boolean', default: false },
    variant: { type: 'radio', options: ['open', 'panel', 'tray'], default: 'tray' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage label="Traffic" size={size[values.layout]} variant={values.variant}>
        <StatGroup
          layout={values.layout}
          items={values.sparklines ? statsWithTrends : statGroups[values.preset]!}
        />
      </BlockStage>
    </div>
  ),
});

export const Layouts = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {layouts.map(layout => (
        <BlockStage key={layout} label="Traffic" size={size[layout]} variant="tray">
          <StatGroup layout={layout} items={statGroups.traffic!} />
        </BlockStage>
      ))}
      {layouts.map(layout => (
        <BlockStage key={layout} label="Traffic" size={size[layout]} variant="tray">
          <StatGroup layout={layout} items={statsWithTrends} />
        </BlockStage>
      ))}
      <BlockStage label="Traffic" size="m" variant="tray">
        <StatGroup items={statsFive} />
      </BlockStage>
    </div>
  </div>
));

export const Presets = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {Object.entries(statGroups).map(([preset, items]) => (
        <BlockStage key={preset} label={preset} size="m" variant="tray">
          <StatGroup items={items} />
        </BlockStage>
      ))}
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates label="Traffic" size="m" skeleton="stat" states={['loading', 'error']}>
    <BlockStage label="Traffic" size="m">
      <StatGroup
        items={statsNoUsage}
        note={
          <BlockMessage kind="empty" icon={false}>
            Numbers appear here once your first operations are reported.
          </BlockMessage>
        }
      />
    </BlockStage>
    <BlockStage label="Traffic" size="m">
      <StatGroup items={statsNoData} />
    </BlockStage>
  </BlockStates>
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {layouts.map(layout => (
        <BlockStage key={layout} label="Traffic" size={size[layout]} variant="tray">
          <StatGroup layout={layout} items={statsEdge} />
        </BlockStage>
      ))}
    </div>
  </div>
));
