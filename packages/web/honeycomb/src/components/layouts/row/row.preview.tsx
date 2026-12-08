import { createPreview, defineControls, type NavPath } from 'react-foundry';
import type { Space } from '../../../styles/space';
import { Row } from './row';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Layouts/Row';

export const Playground = createPreview({
  controls: defineControls({
    gap: {
      type: 'select',
      options: ['1', '1.5', '2', '2.5', '3', '3.5', '4', '5', '6', '8', '10', '12'],
      default: '2',
    },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.outline}>
        <Row gap={Number(values.gap) as Space}>
          <div className={foundationsStyles.placeholder}>One</div>
          <div className={foundationsStyles.placeholder}>
            Two
            <br />
            taller
          </div>
          <div className={foundationsStyles.placeholder}>Three</div>
        </Row>
      </div>
    </div>
  ),
});
