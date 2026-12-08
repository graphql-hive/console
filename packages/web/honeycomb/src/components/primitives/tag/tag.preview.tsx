import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { iconNames } from '../../foundations/icon/icon';
import { Row } from '../../layouts/row/row';
import { Tag } from './tag';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Tag';

const tones = ['neutral', 'accent', 'borage', 'heather'] as const;

export const Playground = createPreview({
  controls: defineControls({
    tone: { type: 'radio', options: [...tones], default: 'neutral' },
    icon: { type: 'select', options: ['none', ...iconNames], default: 'none' },
    mono: { type: 'boolean', default: false },
    children: { type: 'text', default: 'Federation' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <Row gap={2}>
        <Tag
          tone={values.tone}
          icon={values.icon === 'none' ? undefined : values.icon}
          mono={values.mono}
        >
          {values.children}
        </Tag>
      </Row>
    </div>
  ),
});

export const Tones = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={2}>
      {tones.map(tone => (
        <Tag key={tone} tone={tone}>
          {tone}
        </Tag>
      ))}
    </Row>
  </div>
));

export const WithIconAndMono = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={2}>
      <Tag icon="eye-slash">Hidden</Tag>
      <Tag tone="accent" icon="check">
        Default
      </Tag>
      <Tag mono>a1b2c3d</Tag>
    </Row>
  </div>
));
