import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Text } from '../text/text';
import { Card } from './card';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Card';

function Content() {
  return (
    <>
      <Text variant="heading">Schema checks</Text>
      <Text variant="body-dense" tone="secondary">
        3 checks ran this week. 1 found breaking changes.
      </Text>
    </>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'radio', options: ['panel', 'tray', 'open'], default: 'panel' },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.column}>
        <Card variant={values.variant}>
          <Content />
        </Card>
      </div>
    </div>
  ),
});

export const InOneColumn = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.column}>
      <Card variant="panel">
        <Content />
      </Card>
      <Card variant="tray">
        <Content />
      </Card>
      <Card variant="open">
        <Content />
      </Card>
    </div>
  </div>
));
