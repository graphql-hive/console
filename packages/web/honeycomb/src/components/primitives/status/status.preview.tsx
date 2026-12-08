import { createPreview, type NavPath } from 'react-foundry';
import { Status } from '@graphql-hive/honeycomb-primitives';
import { Stack } from '../../layouts/stack/stack';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Status';

export const Tones = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={2}>
      <Status tone="success">Composed</Status>
      <Status tone="warning">Pending</Status>
      <Status tone="danger">Failed</Status>
      <Status tone="info">Checking</Status>
      <Status tone="neutral">Not published</Status>
    </Stack>
  </div>
));
