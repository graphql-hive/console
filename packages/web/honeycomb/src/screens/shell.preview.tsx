import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { PageWide } from '../page/page';
import { Stack } from '../stack/stack';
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
      {(chrome, location, scope) => (
        <PageWide {...chrome}>
          <Stack gap={1}>
            <Text variant="overline" tone="tertiary">
              {location.page ? `${scope} / ${location.section}` : scope}
            </Text>
            <Text variant="title" render={<h1 />}>
              {location.page ?? location.section}
            </Text>
          </Stack>
        </PageWide>
      )}
    </FixtureShell>
  ),
});
