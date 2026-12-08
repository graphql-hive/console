import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Row } from '../../layouts/row/row';
import { Stack } from '../../layouts/stack/stack';
import { Avatar } from './avatar';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Patterns/Avatar';

export const Playground = createPreview({
  controls: defineControls({
    name: { type: 'text', default: 'Acme Federation' },
    shape: { type: 'radio', options: ['circle', 'square'], default: 'circle' },
    size: { type: 'radio', options: ['md', 'sm', 'xs'], default: 'md' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <Avatar name={values.name} shape={values.shape} size={values.size} />
    </div>
  ),
});

export const Shapes = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={4}>
      {(['circle', 'square'] as const).map(shape => (
        <Row key={shape} gap={3}>
          {(['md', 'sm', 'xs'] as const).map(size => (
            <Avatar key={size} name="Acme Federation" shape={shape} size={size} />
          ))}
          <Avatar name="platform" shape={shape} />
          <Avatar name="Robin" shape={shape} initials="RB" />
        </Row>
      ))}
    </Stack>
  </div>
));
