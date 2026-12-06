import { createPreview, type NavPath } from 'react-foundry';
import { Row } from '../row/row';
import { Stack } from '../stack/stack';
import { Count } from './count';
import { foundationsStyles } from '../foundations/foundations.css';

export const nav: NavPath = 'Labels/Count';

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
