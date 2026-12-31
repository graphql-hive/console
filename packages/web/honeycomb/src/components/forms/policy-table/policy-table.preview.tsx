import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  organizationPolicyRules,
  policyDefaults,
  policySeverities,
  policyTableLabels,
  projectPolicyRules,
} from '../../../fixtures/policy';
import { PolicyTable, type PolicyTableProps } from './policy-table';
import { blockPreviewStyles } from '../../blocks/block/block.preview.css';

export const nav: NavPath = 'Forms/PolicyTable';

// Holds every rule's state and options, as the app would.
function Held({ columns, viewOnly }: Pick<PolicyTableProps, 'columns' | 'viewOnly'>): ReactElement {
  const [values, setValues] = useState(policyDefaults);
  const [saved, setSaved] = useState({ id: '', at: 0 });
  const set = (key: string, value: unknown) => {
    setValues(all => ({ ...all, [key]: value }));
    if (!key.endsWith('.open')) setSaved(last => ({ id: key.split('.')[0], at: last.at + 1 }));
  };
  return (
    <PolicyTable
      columns={columns}
      viewOnly={viewOnly}
      saved={saved}
      rules={
        columns === 'checkbox'
          ? organizationPolicyRules(values, set)
          : projectPolicyRules(values, set).inherited.filter(rule =>
              ['require-deprecation-reason', 'no-unreachable-types'].includes(rule.id),
            )
      }
      severities={policySeverities}
      onEnabledChange={(id, on) => set(`${id}.state`, on ? 'on' : 'off')}
      onSeverityChange={(id, severity) => set(`${id}.severity`, severity)}
      onOptionsOpenChange={(id, open) => set(`${id}.open`, open)}
      onOverride={id => set(`${id}.state`, 'overridden')}
      onUseInherited={id => set(`${id}.state`, 'inherited')}
      labels={policyTableLabels}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    columns: { type: 'radio', options: ['checkbox', 'inherited'], default: 'checkbox' },
    viewOnly: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <Held key={values.columns} {...values} />
    </div>
  ),
});
