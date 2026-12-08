import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Stack } from '../../layouts/stack/stack';
import { Button } from '../../primitives/button/button';
import { Text } from '../../primitives/text/text';
import { Popover } from './popover';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Floating/Popover';

export const Playground = createPreview({
  controls: defineControls({
    kind: { type: 'radio', options: ['menu', 'panel'], default: 'menu' },
    side: { type: 'radio', options: ['top', 'right', 'bottom', 'left'], default: 'bottom' },
    align: { type: 'radio', options: ['start', 'center', 'end'], default: 'start' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <Popover
        trigger={<Button>Open</Button>}
        label="Schema checks"
        kind={values.kind}
        side={values.side}
        align={values.align}
        defaultOpen
      >
        <Stack gap={1}>
          <Text variant="heading">Schema checks</Text>
          <Text variant="body-dense" tone="secondary">
            3 checks ran this week. 1 found breaking changes.
          </Text>
        </Stack>
      </Popover>
    </div>
  ),
});
