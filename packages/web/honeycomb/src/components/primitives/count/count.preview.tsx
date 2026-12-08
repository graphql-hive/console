import { createPreview, type NavPath } from 'react-foundry';
import { Count } from '@graphql-hive/honeycomb-primitives';
import { Row } from '../../layouts/row/row';
import { Stack } from '../../layouts/stack/stack';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Count';

export const Tones = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={4}>
      <Row gap={2}>
        <Count tone="accent">3</Count>
        <Count tone="accent">12</Count>
        <Count tone="accent">128</Count>
      </Row>
      <Row gap={2}>
        <Count tone="neutral">3</Count>
        <Count tone="neutral">12</Count>
        <Count tone="neutral">128</Count>
      </Row>
    </Stack>
  </div>
));
