import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { FixtureShell } from '../../../screens/fixture-shell';
import { PageHead } from '../page-head/page-head';
import { PageWide } from './page';

export const nav: NavPath = 'Layouts/Shell';

export const Empty = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    scope: { type: 'radio', options: ['organization', 'project', 'target'], default: 'target' },
    unseen: { type: 'boolean', default: false },
  }),
  render: values => (
    <FixtureShell scope={values.scope} unseen={values.unseen}>
      {({ toolbar }, location) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              overline={location.page ? location.section : undefined}
              title={location.page ?? location.section}
            />
          }
        >
          {null}
        </PageWide>
      )}
    </FixtureShell>
  ),
});
