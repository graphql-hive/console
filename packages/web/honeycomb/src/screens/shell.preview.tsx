import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { PageHead } from '../components/layouts/page-head/page-head';
import { PageWide } from '../components/layouts/page/page';
import { FixtureShell } from './fixture-shell';

export const nav: NavPath = 'Screens/Shell';

export const Empty = createPreview({
  controls: defineControls({
    scope: { type: 'radio', options: ['organization', 'project', 'target'], default: 'target' },
    unseen: { type: 'boolean', default: false },
  }),
  render: values => (
    <FixtureShell scope={values.scope} unseen={values.unseen}>
      {(chrome, location) => (
        <PageWide
          {...chrome}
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
