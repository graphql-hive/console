import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Row, type Space } from '@graphql-hive/honeycomb-primitives';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Layouts/Row';

export const Playground = createPreview({
  controls: defineControls({
    gap: {
      type: 'select',
      options: ['1', '1.5', '2', '2.5', '3', '3.5', '4', '5', '6', '8', '10', '12'],
      default: '2',
    },
    align: {
      type: 'radio',
      options: ['center', 'start', 'baseline', 'stretch'],
      default: 'center',
    },
    wrap: { type: 'boolean', default: false },
    narrow: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={values.narrow ? foundationsStyles.narrow : foundationsStyles.outline}>
        <Row gap={Number(values.gap) as Space} align={values.align} wrap={values.wrap}>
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
