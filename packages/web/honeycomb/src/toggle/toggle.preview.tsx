import { createPreview, type NavPath } from 'react-foundry';
import { Row } from '../row/row';
import { Stack } from '../stack/stack';
import { Text } from '../text/text';
import { Toggle } from './toggle';
import * as foundations from '../foundations/foundations.css';

export const nav: NavPath = 'Forms/Toggle';

export const States = createPreview(() => (
  <div className={foundations.page}>
    <Stack gap={3}>
      <Row gap={2} render={<label />}>
        <Toggle />
        <Text>Off</Text>
      </Row>
      <Row gap={2} render={<label />}>
        <Toggle defaultChecked />
        <Text>On</Text>
      </Row>
      <Row gap={2} render={<label />}>
        <Toggle disabled />
        <Text tone="disabled">Disabled</Text>
      </Row>
      <Row gap={2} render={<label />}>
        <Toggle disabled defaultChecked />
        <Text tone="disabled">Disabled, on</Text>
      </Row>
    </Stack>
  </div>
));
