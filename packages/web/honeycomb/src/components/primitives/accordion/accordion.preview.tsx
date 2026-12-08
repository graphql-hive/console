import { useState, type ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { SettingRow } from '../setting-row/setting-row';
import { Text } from '../text/text';
import { Accordion, type AccordionEntry } from './accordion';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Accordion';

function Setting({ title, description }: { title: string; description: string }) {
  const [checked, setChecked] = useState(false);
  return (
    <SettingRow
      title={title}
      description={description}
      checked={checked}
      onCheckedChange={setChecked}
    />
  );
}

const rows = (...titles: string[]): ReactNode =>
  titles.map(title => (
    <Setting
      key={title}
      title={title}
      description={`Members with this role can ${title.toLowerCase()}.`}
    />
  ));

const groups: AccordionEntry[] = [
  {
    value: 'schema',
    title: 'Schema',
    meta: '0 of 2 allowed',
    content: rows('Publish schemas', 'Approve failed checks'),
  },
  {
    value: 'usage',
    title: 'Usage and insights',
    meta: '0 of 3 allowed',
    content: rows('Read usage', 'Report usage', 'Export operations'),
  },
  {
    value: 'tokens',
    title: 'Access tokens, with a title long enough to run into the meta at the end of the row',
    meta: '0 of 1 allowed',
    content: rows('Create access tokens'),
  },
  { value: 'text', title: 'No meta', content: <Text>Any content fits, not only rows.</Text> },
  {
    value: 'billing',
    title: 'Billing',
    meta: 'Owners only',
    disabled: true,
    content: rows('Change the plan'),
  },
];

function Groups({ multiple }: { multiple?: boolean }) {
  const [open, setOpen] = useState<string[]>(['schema']);
  return <Accordion items={groups} value={open} onValueChange={setOpen} multiple={multiple} />;
}

export const Playground = createPreview({
  controls: defineControls({ multiple: { type: 'boolean', default: true } }),
  render: ({ multiple }) => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.reading}>
        <Groups multiple={multiple} />
      </div>
    </div>
  ),
});
