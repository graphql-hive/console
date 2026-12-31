import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BlockStage, BlockStates } from '../../../fixtures/block-states';
import { checkRules, checkRulesEdge, checkRulesNoContracts } from '../../../fixtures/stats';
import { StatGroup } from './stat-group';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/CheckRules';

const label = 'How checks decide';
const footer = {
  href: '#/acme/storefront-api/production/settings/checks',
  children: 'Check settings',
};

export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: Object.keys(checkRules), default: 'populated' },
    contracts: { type: 'boolean', default: true },
    settingsLink: { type: 'boolean', default: true },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <BlockStage
        label={label}
        size="full"
        variant="tray"
        footer={values.settingsLink ? footer : undefined}
      >
        <StatGroup
          items={
            values.contracts
              ? checkRules[values.state]!
              : checkRules[values.state]!.filter(entry => entry.label !== 'Contracts')
          }
        />
      </BlockStage>
    </div>
  ),
});

export const Rules = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      {Object.entries(checkRules).map(([state, items]) => (
        <BlockStage key={state} label={label} size="full" variant="tray" footer={footer}>
          <StatGroup items={items} />
        </BlockStage>
      ))}
      <BlockStage label={label} size="full" variant="tray">
        <StatGroup items={checkRulesNoContracts} />
      </BlockStage>
    </div>
  </div>
));

export const States = createPreview(() => (
  <BlockStates label={label} size="full" skeleton="stat" states={['loading', 'error']} />
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      <BlockStage label={label} size="full" variant="tray">
        <StatGroup items={checkRulesEdge} />
      </BlockStage>
      <BlockStage label={label} size="m" variant="tray">
        <StatGroup items={checkRulesEdge} />
      </BlockStage>
      <BlockStage label={label} variant="tray">
        <StatGroup items={checkRules.populated!} />
      </BlockStage>
    </div>
  </div>
));
