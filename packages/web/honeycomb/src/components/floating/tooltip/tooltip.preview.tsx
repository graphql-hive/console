import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button, Tooltip } from '@graphql-hive/honeycomb-primitives';
import { Row } from '../../layouts/row/row';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Floating/Tooltip';

export const Playground = createPreview({
  controls: defineControls({
    content: { type: 'text', default: 'Only the owner can publish' },
    keys: { type: 'text', default: '' },
    side: { type: 'radio', options: ['top', 'right', 'bottom', 'left'], default: 'top' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <Tooltip
        content={values.content}
        keys={values.keys.trim() ? values.keys.trim().split(/\s+/) : undefined}
        side={values.side}
        delay={0}
      >
        <Button>Hover or focus me</Button>
      </Tooltip>
    </div>
  ),
});

export const WithShortcut = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={2}>
      <Tooltip content="Search" keys={['⌘', 'K']}>
        <Button tooltip={false} iconOnly icon="magnifying-glass" label="Search" />
      </Tooltip>
      <Tooltip content="Checks" keys={['C']} side="right">
        <Button
          tooltip={false}
          iconOnly
          icon="check-square-offset"
          label="Checks"
          variant="ghost"
        />
      </Tooltip>
    </Row>
  </div>
));

export const OnIconAndDisabledButtons = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={2}>
      <Tooltip content="Settings">
        <Button tooltip={false} iconOnly icon="gear" label="Settings" variant="ghost" />
      </Tooltip>
      <Tooltip content="Only the owner can publish">
        <Button variant="primary" disabled focusableWhenDisabled>
          Publish
        </Button>
      </Tooltip>
    </Row>
  </div>
));
