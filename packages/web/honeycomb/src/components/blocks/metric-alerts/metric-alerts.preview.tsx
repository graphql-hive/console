import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { dataBlockLabels } from '../../../fixtures/labels';
import { alertPages, alertPageText, alertStateNames } from '../../../fixtures/metric-alert-pages';
import { AlertManage } from './alert-manage';
import { AlertLinks, AlertSendsTo } from './alert-sends-to';
import { AlertStateBlock } from './alert-state-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/MetricAlerts';

const text = alertPageText;
const page = alertPages['checkout-p95'];

/** Figma's Block / State: an alert's states over the range, with a legend. */
export const State = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: ['populated', 'loading', 'error'], default: 'populated' },
    paused: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <AlertStateBlock
        state={values.state}
        segments={values.paused ? [...page.weekNormal, { state: 'paused', share: 40 }] : page.week}
        legend={values.paused ? ['normal', 'pending', 'firing', 'recovering', 'paused'] : undefined}
        labels={{ ...dataBlockLabels(text.state.title), ...text.state, states: alertStateNames }}
        onRetry={() => {}}
      />
    </div>
  ),
});

function Manage(): ReactElement {
  const [checking, setChecking] = useState(true);
  return (
    <AlertManage
      checking={checking}
      onCheckingChange={setChecking}
      description={checking ? text.manage.on : text.manage.off}
      onDelete={() => {}}
      labels={text.manage}
    />
  );
}

/** The trays beside an alert: where it sends, where to read more, and Manage. */
export const Aside = createPreview({
  controls: defineControls({
    channels: { type: 'radio', options: ['two', 'none'], default: 'two' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.s}>
        <div className={blockPreviewStyles.stack}>
          <AlertSendsTo
            channels={values.channels === 'none' ? [] : page.channels}
            link={{ href: '#', children: text.channels }}
            labels={text.sendsTo}
          />
          <AlertLinks
            links={[
              { id: 'insights', href: '#', children: page.links.insights },
              { id: 'traces', href: '#', children: page.links.traces },
            ]}
            labels={{ title: page.more }}
          />
          <Manage />
        </div>
      </div>
    </div>
  ),
});
