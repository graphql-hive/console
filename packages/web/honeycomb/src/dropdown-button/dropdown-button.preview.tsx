import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { iconNames } from '../icon/icon';
import { Row } from '../row/row';
import { Stack } from '../stack/stack';
import { DropdownButton, type DropdownButtonProps } from './dropdown-button';
import * as foundations from '../foundations/foundations.css';
import * as preview from './dropdown-button.preview.css';

export const nav: NavPath = 'Navigation/DropdownButton';

const views = ['Operations & clients', 'Operations', 'Clients'] as const;

function Views(props: Omit<DropdownButtonProps, 'children' | 'items'>) {
  const [view, setView] = useState<string>(views[0]);
  return (
    <DropdownButton
      {...props}
      items={[
        {
          type: 'radio',
          value: view,
          onValueChange: setView,
          options: views.map(name => ({ value: name, label: name })),
        },
      ]}
    >
      {view}
    </DropdownButton>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'radio', options: ['raised', 'inset'], default: 'raised' },
    size: { type: 'radio', options: ['md', 'sm'], default: 'md' },
    icon: { type: 'select', options: ['none', ...iconNames], default: 'none' },
    disabled: { type: 'boolean', default: false },
  }),
  render: values => {
    const button = (
      <Views
        variant={values.variant}
        size={values.size}
        icon={values.icon === 'none' ? undefined : values.icon}
        disabled={values.disabled}
      />
    );
    return (
      <div className={foundations.page}>
        <Row gap={2}>
          {values.variant === 'inset' ? <div className={preview.surface}>{button}</div> : button}
        </Row>
      </div>
    );
  },
});

export const Styles = createPreview(() => (
  <div className={foundations.page}>
    <Stack gap={4}>
      <Row gap={2}>
        <Views />
        <Views size="sm" />
        <Views icon="funnel-simple" />
        <Views disabled />
      </Row>
      <Row gap={2}>
        <div className={preview.surface}>
          <Row gap={2}>
            <Views variant="inset" />
            <Views variant="inset" size="sm" />
            <Views variant="inset" icon="funnel-simple" />
            <Views variant="inset" disabled />
          </Row>
        </div>
      </Row>
    </Stack>
  </div>
));

export const LongLabel = createPreview(() => (
  <div className={foundations.page}>
    <div className={preview.narrow}>
      <DropdownButton
        items={[
          {
            type: 'radio',
            value: 'all',
            onValueChange: () => {},
            options: [{ value: 'all', label: 'Operations, clients and subgraphs' }],
          },
        ]}
      >
        Operations, clients and subgraphs
      </DropdownButton>
    </div>
  </div>
));
