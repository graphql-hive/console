import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  appDeploymentPage,
  appDeploymentText,
  appOperations,
} from '../../../fixtures/app-deployment';
import { appRulesText, appRulesValue } from '../../../fixtures/apps';
import { FactsBlock } from '../facts-block/facts-block';
import { AppOperationDetail } from './app-operation-detail';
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

const checkout = appOperations(2)[1]!;

/** What an open operation row shows on an app deployment: the document over its links. */
export const OperationDetail = createPreview({
  render: () => (
    <div className={blockPreviewStyles.page}>
      <div style={{ width: 760 }}>
        <AppOperationDetail
          document={checkout.document}
          links={[
            { id: 'insights', children: appDeploymentText.insights(checkout.name), href: '#' },
            { id: 'lab', children: appDeploymentText.lab, href: '#' },
          ]}
        />
      </div>
    </div>
  ),
});

const answers = {
  no: ['web-app', '4.12.0'],
  maybe: ['android', '2.6.0'],
  yes: ['checkout-widget', '0.9.0'],
} as const;

/** Figma's Can it be retired? block: a `FactsBlock` with a link to the app rules. */
export const CanItBeRetired = createPreview({
  controls: defineControls({
    answer: { type: 'radio', options: ['no', 'maybe', 'yes'] as const, default: 'no' },
  }),
  render: ({ answer }) => (
    <div className={blockPreviewStyles.page}>
      <div style={{ width: 301 }}>
        <FactsBlock
          facts={appDeploymentPage(answers[answer][0], answers[answer][1])!.retire!.facts}
          link={{ children: appDeploymentText.rules, href: '#' }}
          labels={{ title: appDeploymentText.canRetire }}
        />
      </div>
    </div>
  ),
});
