import { useState, type ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  Accordion,
  SettingRow,
  Text,
  type AccordionEntry,
} from '@graphql-hive/honeycomb-primitives';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { accordionPreviewStyles } from './accordion.preview.css';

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

function Groups({ multiple, density }: { multiple?: boolean; density?: 'default' | 'dense' }) {
  const [open, setOpen] = useState<string[]>(['schema']);
  return (
    <Accordion
      items={groups}
      value={open}
      onValueChange={setOpen}
      multiple={multiple}
      density={density}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    multiple: { type: 'boolean', default: true },
    density: { type: 'select', options: ['default', 'dense'], default: 'default' },
  }),
  render: ({ multiple, density }) => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.reading}>
        <Groups multiple={multiple} density={density} />
      </div>
    </div>
  ),
});

function Tree() {
  const [open, setOpen] = useState<string[]>(['order', 'items']);
  const [items, setItems] = useState(['Item 1', 'Item 2']);
  const [added, setAdded] = useState(3);

  return (
    <Accordion
      density="dense"
      value={open}
      onValueChange={setOpen}
      items={[
        {
          value: 'order',
          title: '$order',
          meta: '2 fields',
          content: (
            <>
              <div className={accordionPreviewStyles.row}>
                <Text>cartId</Text>
              </div>
              <Accordion
                density="dense"
                value={open}
                onValueChange={setOpen}
                items={[
                  {
                    value: 'items',
                    title: 'items',
                    meta: items.length === 1 ? '1 item' : `${items.length} items`,
                    actions: [
                      {
                        icon: 'plus',
                        label: 'Add an item',
                        onClick: () => {
                          setItems([...items, `Item ${added}`]);
                          setAdded(added + 1);
                        },
                      },
                    ],
                    content: (
                      <Accordion
                        density="dense"
                        value={open}
                        onValueChange={setOpen}
                        items={items.map((item, index) => ({
                          value: item,
                          title: item,
                          striped: index % 2 === 0,
                          actions: [
                            {
                              icon: 'x',
                              label: `Remove ${item}`,
                              onClick: () => setItems(items.filter(other => other !== item)),
                            },
                          ],
                          content: (
                            <div className={accordionPreviewStyles.row}>
                              <Text>upc</Text>
                            </div>
                          ),
                        }))}
                      />
                    ),
                  },
                ]}
              />
            </>
          ),
        },
      ]}
    />
  );
}

export const DenseTree = createPreview({
  label: 'Dense, nested, with actions',
  render: () => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.narrow}>
        <Tree />
      </div>
    </div>
  ),
});
