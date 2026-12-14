import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { FormActions } from '@graphql-hive/honeycomb-primitives';
import { Stack } from '../../layouts/stack/stack';
import { Steps } from './steps';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/Steps';

const names = ['Details', 'Permissions', 'Assign', 'Review'];

export const Playground = createPreview({
  controls: defineControls({
    count: { type: 'radio', options: ['2', '3', '4'], default: '3' },
    current: { type: 'radio', options: ['1', '2', '3', '4'], default: '1' },
  }),
  render: ({ count, current }) => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.wide}>
        <Steps
          label="Progress"
          steps={[...names.slice(0, Number(count) - 1), 'Review'].map(label => ({ label }))}
          current={Number(current) - 1}
        />
      </div>
    </div>
  ),
});

function Walk() {
  const [current, setCurrent] = useState(0);
  const last = current === 2;
  return (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.wide}>
        <Stack gap={3}>
          <Steps
            label="Progress"
            steps={[{ label: 'Details' }, { label: 'Permissions' }, { label: 'Review' }]}
            current={current}
          />
          <FormActions
            actions={[
              current === 0
                ? { label: 'Cancel', variant: 'secondary', onClick: () => setCurrent(0) }
                : { label: 'Back', variant: 'secondary', onClick: () => setCurrent(current - 1) },
              {
                label: last ? 'Create' : 'Next',
                variant: 'primary',
                onClick: () => setCurrent(last ? 0 : current + 1),
              },
            ]}
          />
        </Stack>
      </div>
    </div>
  );
}

export const WithActions = createPreview(() => <Walk />);

export const LongNames = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <Steps
        label="Progress"
        steps={[
          { label: 'Organization details' },
          { label: 'Permissions and resources' },
          { label: 'Assign to members' },
          { label: 'Review and create' },
        ]}
        current={1}
      />
    </div>
  </div>
));
