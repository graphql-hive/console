import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { SettingRow, type SettingRowProps } from '@graphql-hive/honeycomb-primitives';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/SettingRow';

const controls = defineControls({
  title: { type: 'text', default: 'Slack alerts' },
  description: { type: 'text', default: 'Post schema changes to #graph-changes.' },
  disabled: { type: 'boolean', default: false },
});

function Setting(props: Omit<SettingRowProps, 'checked' | 'onCheckedChange'> & { on?: boolean }) {
  const { on = false, ...rest } = props;
  const [checked, setChecked] = useState(on);
  return <SettingRow {...rest} checked={checked} onCheckedChange={setChecked} />;
}

export const Playground = createPreview({
  controls,
  render: ({ title, description, disabled }) => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.reading}>
        <Setting on title={title} description={description || undefined} disabled={disabled} />
      </div>
    </div>
  ),
});

export const List = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.reading}>
      <Setting on title="Slack alerts" description="Post schema changes to #graph-changes." />
      <Setting
        title="Email digest"
        description="A summary of the week: schema changes, failed checks and the operations that slowed down the most, sent to every member on Monday morning."
      />
      <Setting title="Block breaking changes" />
      <Setting
        on
        disabled
        title="Require single sign-on"
        description="Only an owner can change this."
      />
      <Setting disabled title="Keep an audit log" description="Included in your plan." />
    </div>
  </div>
));
