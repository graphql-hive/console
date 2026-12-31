import { createPreview, type NavPath } from 'react-foundry';
import { Row } from '@graphql-hive/honeycomb-primitives';
import { Logo } from './logo';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Foundations/Logo';

export const Kinds = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={6}>
      <Logo label="Hive" />
      <Logo kind="wordmark" label="Hive" />
    </Row>
  </div>
));
