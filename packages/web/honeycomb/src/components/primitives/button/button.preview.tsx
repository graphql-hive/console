import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { iconNames } from '../../foundations/icon/icon';
import { Row } from '../../layouts/row/row';
import { Stack } from '../../layouts/stack/stack';
import { Button } from './button';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Button';

const variants = ['primary', 'soft', 'secondary', 'ghost', 'danger'] as const;

export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'select', options: [...variants], default: 'primary' },
    size: { type: 'radio', options: ['md', 'sm'], default: 'md' },
    icon: { type: 'select', options: ['none', ...iconNames], default: 'none' },
    disabled: { type: 'boolean', default: false },
    children: { type: 'text', default: 'Publish schema' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <Row gap={2}>
        <Button
          variant={values.variant}
          size={values.size}
          icon={values.icon === 'none' ? undefined : values.icon}
          disabled={values.disabled}
        >
          {values.children}
        </Button>
      </Row>
    </div>
  ),
});

export const Variants = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={4}>
      {(['md', 'sm'] as const).map(size => (
        <Row key={size} gap={2}>
          {variants.map(variant => (
            <Button key={variant} variant={variant} size={size}>
              {variant}
            </Button>
          ))}
        </Row>
      ))}
    </Stack>
  </div>
));

export const WithIcon = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={2}>
      <Button variant="primary" icon="plus">
        New target
      </Button>
      <Button variant="secondary" icon="upload-simple">
        Publish
      </Button>
      <Button variant="ghost" size="sm" icon="funnel-simple">
        Filter
      </Button>
    </Row>
  </div>
));

export const IconOnly = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={4}>
      {(['md', 'sm'] as const).map(size => (
        <Row key={size} gap={2}>
          {variants.map(variant => (
            <Button
              key={variant}
              iconOnly
              variant={variant}
              size={size}
              icon="gear"
              label="Settings"
            />
          ))}
        </Row>
      ))}
      <Row gap={2}>
        <Button iconOnly variant="ghost" size="xs" icon="x" label="Dismiss" />
        <Button iconOnly variant="ghost" size="xs" icon="dots-three" label="More" />
      </Row>
    </Stack>
  </div>
));

export const Disabled = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={2}>
      {variants.map(variant => (
        <Button key={variant} variant={variant} disabled>
          {variant}
        </Button>
      ))}
    </Row>
  </div>
));

export const Open = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={2}>
      {variants.map(variant => (
        <Button key={variant} variant={variant} aria-expanded>
          {variant}
        </Button>
      ))}
      <Button iconOnly variant="ghost" icon="dots-three" label="More" aria-expanded />
    </Row>
  </div>
));

export const WithShortcut = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={2}>
      <Button variant="primary" shortcut={['⌘', 'Enter']}>
        Publish
      </Button>
      <Button variant="secondary" shortcut={['⌘', 'K']}>
        Search
      </Button>
      <Button variant="ghost" size="sm" shortcut={['Esc']}>
        Cancel
      </Button>
    </Row>
  </div>
));

export const Split = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={4}>
      {(['md', 'sm'] as const).map(size => (
        <Row key={size} gap={2}>
          {variants.map(variant => (
            <Button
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
            </Button>
          ))}
        </Row>
      ))}
      <Row gap={2}>
        <Button variant="secondary" split={{ label: 'More ways to publish' }} disabled>
          Disabled
        </Button>
      </Row>
    </Stack>
  </div>
));

export const ActivityDot = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={2}>
      <Button iconOnly dot variant="ghost" icon="bell" label="Activity, 3 new" />
      <Button iconOnly dot variant="ghost" size="sm" icon="bell" label="Activity, 3 new" />
      <Button iconOnly dot variant="secondary" icon="bell" label="Activity, 3 new" />
      <Button iconOnly dot variant="soft" icon="bell" label="Activity, 3 new" />
      <Button iconOnly dot variant="primary" icon="bell" label="Activity, 3 new" />
    </Row>
  </div>
));

export const AsLink = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={2}>
      <Button href="#docs">Read the docs</Button>
      <Button href="#new" variant="primary" icon="plus">
        New project
      </Button>
      <Button href="#settings" iconOnly variant="ghost" icon="gear" label="Settings" />
      <Button href="#docs" disabled>
        Disabled
      </Button>
    </Row>
  </div>
));
