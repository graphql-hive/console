import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '../button/button';
import { Row } from '../row/row';
import { Tooltip } from './tooltip';
import * as foundations from '../foundations/foundations.css';

export const nav: NavPath = 'Floating/Tooltip';

export const Playground = createPreview({
  controls: defineControls({
    content: { type: 'text', default: 'Only the owner can publish' },
    side: { type: 'radio', options: ['top', 'right', 'bottom', 'left'], default: 'top' },
  }),
  render: values => (
    <div className={foundations.page}>
      <Tooltip content={values.content} side={values.side} delay={0}>
        <Button>Hover or focus me</Button>
      </Tooltip>
    </div>
  ),
});

export const OnIconAndDisabledButtons = createPreview(() => (
  <div className={foundations.page}>
    <Row gap={2}>
      <Tooltip content="Settings">
        <Button iconOnly icon="gear" label="Settings" variant="ghost" />
      </Tooltip>
      <Tooltip content="Only the owner can publish">
        <Button variant="primary" disabled focusableWhenDisabled>
          Publish
        </Button>
      </Tooltip>
    </Row>
  </div>
));
