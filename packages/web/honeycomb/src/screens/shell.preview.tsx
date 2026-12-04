import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Text } from '../text/text';
import { FixtureShell } from './fixture-shell';

export const nav: NavPath = 'Screens/Shell';

export const Empty = createPreview({
  controls: defineControls({
    scope: { type: 'radio', options: ['organization', 'project', 'target'], default: 'target' },
    unseen: { type: 'boolean', default: false },
  }),
  render: values => (
    <FixtureShell scope={values.scope} unseen={values.unseen}>
      {location => (
        <>
          <Text variant="overline" tone="tertiary">
            {location.page ? `${values.scope} / ${location.section}` : values.scope}
          </Text>
          <Text variant="title" render={<h1 />}>
            {location.page ?? location.section}
          </Text>
        </>
      )}
    </FixtureShell>
  ),
});
