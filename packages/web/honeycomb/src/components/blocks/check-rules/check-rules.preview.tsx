import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  checkRulesClients,
  checkRulesDeployments,
  checkRulesPage,
  checkRulesTargets,
  checkRulesValue,
  dangerousChangeSelected,
  dangerousChangeTypes,
} from '../../../fixtures/check-rules';
import { BreakingChangeRule } from './breaking-change-rule';
import { CompositionRule } from './composition-rule';
import { DangerousChangeRule } from './dangerous-change-rule';
import { RulesElsewhere } from './rules-elsewhere';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/CheckRulesPage';

const text = checkRulesPage;
const width = { width: 760 };
type Flags = { readOnly: boolean; loading: boolean };

function BreakingRule({ readOnly, loading }: Flags): ReactElement {
  const [enabled, setEnabled] = useState(true);
  const [value, setValue] = useState(checkRulesValue);
  const dirty = JSON.stringify(value) !== JSON.stringify(checkRulesValue);
  return (
    <div className={blockPreviewStyles.page}>
      <div style={width}>
        <BreakingChangeRule
          loading={loading}
          enabled={enabled}
          onEnabledChange={setEnabled}
          value={value}
          onValueChange={setValue}
          targets={checkRulesTargets}
          clients={checkRulesClients}
          deployments={checkRulesDeployments}
          readOnly={readOnly}
          save={{
            label: text.save,
            disabled: !dirty,
            status: dirty ? text.status.unsaved : text.status.saved,
            onClick: () => {},
          }}
          labels={text.breaking}
        />
      </div>
    </div>
  );
}

const flags = defineControls({
  readOnly: { type: 'boolean', default: false },
  loading: { type: 'boolean', default: false },
});

/** Figma's Breaking changes block. Turn the switch off to hide the usage rule. */
export const Breaking = createPreview({
  controls: flags,
  render: values => <BreakingRule {...values} />,
});

function DangerousRule({ readOnly, loading }: Flags): ReactElement {
  const [enabled, setEnabled] = useState(true);
  const [failAll, setFailAll] = useState(false);
  const [selected, setSelected] = useState<readonly string[]>(dangerousChangeSelected);
  const dirty =
    failAll || [...selected].sort().join() !== [...dangerousChangeSelected].sort().join();
  return (
    <div className={blockPreviewStyles.page}>
      <div style={width}>
        <DangerousChangeRule
          loading={loading}
          enabled={enabled}
          onEnabledChange={setEnabled}
          failAll={failAll}
          onFailAllChange={setFailAll}
          types={dangerousChangeTypes}
          selected={selected}
          onSelectedChange={setSelected}
          notice={text.dangerousNotice}
          readOnly={readOnly}
          save={{
            label: text.save,
            disabled: !dirty,
            status: dirty ? text.status.unsaved : text.status.saved,
            onClick: () => {},
          }}
          labels={text.dangerous}
        />
      </div>
    </div>
  );
}

/** Figma's Dangerous changes block, on. The list of kinds shows only while the switch is on. */
export const Dangerous = createPreview({
  controls: flags,
  render: values => <DangerousRule {...values} />,
});

/** Figma's Composition and Also part of a check blocks: read only, with links to where each is set. */
export const SetElsewhere = createPreview({
  controls: defineControls({
    pinned: { type: 'boolean', default: false },
    loading: { type: 'boolean', default: false },
  }),
  render: ({ pinned, loading }) => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.stack} style={width}>
        <CompositionRule
          loading={loading}
          rows={text.composition.rows(pinned)}
          link={{ children: text.composition.link, href: '#' }}
          labels={text.composition}
        />
        <RulesElsewhere
          loading={loading}
          rules={[text.elsewhere.policy, text.elsewhere.contracts].map(entry => ({
            rule: entry.rule,
            now: entry.now,
            link: { children: entry.link, href: '#' },
          }))}
          labels={text.elsewhere}
        />
      </div>
    </div>
  ),
});
