import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Grid, type GridProps } from '@graphql-hive/honeycomb-primitives';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Layouts/Grid';

export const Playground = createPreview({
  controls: defineControls({
    columns: { type: 'radio', options: ['2', '3', '4'], default: '3' },
    gap: { type: 'radio', options: ['3', '4', '6', '8'], default: '4' },
    align: { type: 'radio', options: ['stretch', 'start'], default: 'stretch' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.outline}>
        <Grid
          columns={Number(values.columns) as GridProps['columns']}
          gap={Number(values.gap) as GridProps['gap']}
          align={values.align}
        >
          {['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'].map(label => (
            <div key={label} className={foundationsStyles.placeholder}>
              {label}
              {label === 'Two' ? (
                <>
                  <br />
                  taller
                </>
              ) : null}
            </div>
          ))}
        </Grid>
      </div>
    </div>
  ),
});
