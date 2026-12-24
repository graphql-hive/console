import { createPreview, type NavPath } from 'react-foundry';
import { Row, SplitButton, Stack } from '@graphql-hive/honeycomb-primitives';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/SplitButton';

const variants = ['primary', 'soft', 'secondary', 'ghost', 'danger'] as const;

export const Variants = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={4}>
      {(['md', 'sm'] as const).map(size => (
        <Row key={size} gap={2}>
          {variants.map(variant => (
            <SplitButton
              key={variant}
              variant={variant}
              size={size}
              split={{
                label: 'More ways to publish',
                items: [
                  { label: 'Publish to staging', icon: 'upload-simple' },
                  { label: 'Schedule', icon: 'clock-counter-clockwise' },
                ],
              }}
            >
              {variant}
            </SplitButton>
          ))}
        </Row>
      ))}
      <Row gap={2}>
        <SplitButton variant="secondary" split={{ label: 'More ways to publish' }} disabled>
          Disabled
        </SplitButton>
      </Row>
    </Stack>
  </div>
));
