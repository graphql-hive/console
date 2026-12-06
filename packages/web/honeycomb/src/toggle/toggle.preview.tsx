import { createPreview, type NavPath } from 'react-foundry';
import { Row } from '../row/row';
import { SectionHead } from '../section-head/section-head';
import { Stack } from '../stack/stack';
import { Text } from '../text/text';
import { Toggle } from './toggle';
import { foundationsStyles } from '../foundations/foundations.css';

export const nav: NavPath = 'Forms/Toggle';

export const States = createPreview(() => (
  <div className={foundationsStyles.page}>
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

export const Labeled = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={6}>
      <Row gap={6}>
        <Toggle label="Show descriptions" />
        <Toggle label="Show descriptions" defaultChecked />
        <Toggle label="Show descriptions" disabled />
      </Row>
      <div className={foundationsStyles.reading}>
        <SectionHead
          label="Fields"
          count={24}
          control={<Toggle label="Show descriptions" defaultChecked />}
        />
      </div>
    </Stack>
  </div>
));
