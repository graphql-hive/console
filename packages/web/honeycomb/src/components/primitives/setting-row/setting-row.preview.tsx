import { useState } from 'react';
import type { ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { SettingRow } from '@graphql-hive/honeycomb-primitives';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/SettingRow';

const controls = defineControls({
  title: { type: 'text', default: 'Slack alerts' },
  description: { type: 'text', default: 'Post schema changes to #graph-changes.' },
  disabled: { type: 'boolean', default: false },
  saves: { type: 'boolean', default: false },
});

function Setting(props: {
  title: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  on?: boolean;
  saves?: boolean;
}) {
  const { on = false, saves: _saves, ...rest } = props;
  const [checked, setChecked] = useState(on);
  const [saves, setSaves] = useState(0);
  return (
    <SettingRow
      {...rest}
      checked={checked}
      onCheckedChange={next => {
        setChecked(next);
        setSaves(count => count + 1);
      }}
      saved={props.saves ? { label: 'Saved', at: saves } : undefined}
    />
  );
}

export const Playground = createPreview({
  controls,
  render: ({ title, description, disabled, saves }) => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.reading}>
        <Setting
          on
          title={title}
          description={description || undefined}
          disabled={disabled}
          saves={saves}
        />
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

export const WithAction = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.reading}>
      <SettingRow
        title="Getting started"
        description="acme · hidden 21 Nov 2026"
        action={{ label: 'Show again', onClick: () => {} }}
      />
      <SettingRow
        title="Personal access tokens"
        description="Tokens that act as you in the CLI and the API."
        action={{ label: 'Create token', onClick: () => {} }}
      />
      <SettingRow
        title="Personal access tokens"
        description="Loading…"
        action={{ label: 'Create token', onClick: () => {}, disabled: true }}
      />
    </div>
  </div>
));

function Choice() {
  const [value, setValue] = useState('list');
  return (
    <SettingRow
      title="Open documents"
      description="Show the documents you have open as tabs over the editor, or in a list."
      options={[
        { value: 'tabs', label: 'Tabs' },
        { value: 'list', label: 'List' },
      ]}
      value={value}
      onValueChange={setValue}
    />
  );
}

export const WithOptions = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.reading}>
      <Choice />
      <Setting on title="Show field types" />
    </div>
  </div>
));
