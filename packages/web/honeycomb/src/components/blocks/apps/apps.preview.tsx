import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { appRulesText, appRulesValue } from '../../../fixtures/apps';
import { AppRetireRule } from './app-retire-rule';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/Apps';

const text = appRulesText;
type Flags = { readOnly: boolean; loading: boolean };

function RetireRule({ readOnly, loading }: Flags): ReactElement {
  const [value, setValue] = useState(appRulesValue);
  const dirty = JSON.stringify(value) !== JSON.stringify(appRulesValue);
  return (
    <div className={blockPreviewStyles.page}>
      <div style={{ width: 760 }}>
        <AppRetireRule
          loading={loading}
          value={value}
          onValueChange={setValue}
          readOnly={readOnly}
          save={{
            label: text.save,
            disabled: !dirty,
            status: dirty ? text.status.unsaved : text.status.saved,
            onClick: () => {},
          }}
          labels={text.rule}
        />
      </div>
    </div>
  );
}

/** Figma's Retiring a deployment block. Turn the switch off to hide the rules. */
export const RetireRules = createPreview({
  controls: defineControls({
    readOnly: { type: 'boolean', default: false },
    loading: { type: 'boolean', default: false },
  }),
  render: values => <RetireRule {...values} />,
});
