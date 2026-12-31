import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Stack, type Space } from '@graphql-hive/honeycomb-primitives';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Layouts/Stack';

export const Playground = createPreview({
  controls: defineControls({
    gap: {
      type: 'select',
      options: ['1', '1.5', '2', '2.5', '3', '3.5', '4', '5', '6', '8', '10', '12'],
      default: '4',
    },
    align: { type: 'radio', options: ['stretch', 'start'], default: 'stretch' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.outline}>
        <Stack gap={Number(values.gap) as Space} align={values.align}>
          <div className={foundationsStyles.placeholder}>One</div>
          <div className={foundationsStyles.placeholder}>Two</div>
          <div className={foundationsStyles.placeholder}>Three</div>
        </Stack>
      </div>
    </div>
  ),
});
