import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Text, type TextVariant } from '@graphql-hive/honeycomb-primitives';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Text';

const variants: TextVariant[] = [
  'display',
  'title',
  'heading',
  'metric',
  'body',
  'body-dense',
  'label',
  'overline',
  'code',
  'code-small',
  'voice-hero',
  'voice-display',
  'voice-title',
  'voice-heading',
  'voice-lede',
  'voice-body',
  'voice-body-dense',
];

export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'select', options: variants, default: 'body' },
    tone: {
      type: 'select',
      options: ['inherit', 'primary', 'secondary', 'tertiary', 'disabled'],
      default: 'inherit',
    },
    children: { type: 'text', default: 'Schema checks caught 3 breaking changes this week' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <Text variant={values.variant} tone={values.tone === 'inherit' ? undefined : values.tone}>
        {values.children}
      </Text>
    </div>
  ),
});

export const Tones = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Text tone="primary">Primary: body text, headings, values</Text>
    <Text tone="secondary">Secondary: labels, descriptions, column headers</Text>
    <Text tone="tertiary">Tertiary: timestamps, metadata, placeholders</Text>
    <Text tone="disabled">Disabled: pair with a reason</Text>
  </div>
));

export const AsOtherElements = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Text variant="title" render={<h2 />}>
      Rendered as an h2
    </Text>
    <Text variant="voice-lede" tone="secondary" render={<p />}>
      Rendered as a paragraph, with no margin of its own.
    </Text>
  </div>
));
