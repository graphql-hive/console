import { createPreview, type NavPath } from 'react-foundry';
import { Checkbox, Text } from '@graphql-hive/honeycomb-primitives';
import { Row } from '../../layouts/row/row';
import { Stack } from '../../layouts/stack/stack';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Checkbox';

export const States = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={3}>
      <Row gap={2} render={<label />}>
        <Checkbox />
        <Text>Unchecked</Text>
      </Row>
      <Row gap={2} render={<label />}>
        <Checkbox defaultChecked />
        <Text>Checked</Text>
      </Row>
      <Row gap={2} render={<label />}>
        <Checkbox disabled />
        <Text tone="disabled">Disabled</Text>
      </Row>
      <Row gap={2} render={<label />}>
        <Checkbox disabled defaultChecked />
        <Text tone="disabled">Disabled, checked</Text>
      </Row>
    </Stack>
  </div>
));
