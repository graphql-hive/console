import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Text } from '../../primitives/text/text';
import { Icon, iconNames } from './icon';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Foundations/Icon';

export const Playground = createPreview({
  controls: defineControls({
    name: { type: 'select', options: iconNames, default: 'bell' },
    size: { type: 'radio', options: ['12', '16', '24'], default: '16' },
    label: { type: 'text', default: '' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <Icon name={values.name} size={Number(values.size)} label={values.label || undefined} />
    </div>
  ),
});

export const AllIcons = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.tiles}>
      {iconNames.map(name => (
        <div key={name} className={foundationsStyles.iconTile}>
          <Icon name={name} />
          <Text variant="code-small" tone="secondary">
            {name}
          </Text>
        </div>
      ))}
    </div>
  </div>
));

export const Sizes = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.tiles}>
      <Icon name="gear" size={12} />
      <Icon name="gear" />
      <Icon name="gear" size={24} />
    </div>
  </div>
));

export const InheritsTextColor = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Text tone="tertiary">
      <Icon name="clock-counter-clockwise" /> Published 3 minutes ago
    </Text>
  </div>
));
