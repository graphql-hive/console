import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Grid } from './grid';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Layouts/Grid';

export const Playground = createPreview({
  controls: defineControls({
    columns: { type: 'radio', options: ['2', '3', '4'], default: '3' },
    gap: { type: 'radio', options: ['4', '6', '8'], default: '4' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.outline}>
        <Grid columns={Number(values.columns) as 2 | 3 | 4} gap={Number(values.gap) as 4 | 6 | 8}>
          {['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'].map(label => (
            <div key={label} className={foundationsStyles.placeholder}>
              {label}
            </div>
          ))}
        </Grid>
      </div>
    </div>
  ),
});
