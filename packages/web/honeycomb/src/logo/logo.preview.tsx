import { createPreview, type NavPath } from 'react-foundry';
import { Row } from '../row/row';
import { Logo } from './logo';
import { foundationsStyles } from '../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Logo';

export const Kinds = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={6}>
      <Logo label="Hive" />
      <Logo kind="wordmark" label="Hive" />
    </Row>
  </div>
));
