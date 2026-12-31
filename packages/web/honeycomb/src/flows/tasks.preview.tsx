import type { ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { PageHead } from '../components/layouts/page-head/page-head';
import { PageWide } from '../components/layouts/page/page';
import type { Scope } from '../fixtures/navigation';
import type { Location } from '../fixtures/use-place';
import { FixtureShell } from '../screens/fixture-shell';

export const nav: NavPath = 'Flows/Tasks';

type TaskProps = { scope: Scope; startOn?: Location; unseen?: boolean };

/** The working shell on a page that only says where the person is, so a task's end can be seen. */
function Task({ scope, startOn, unseen }: TaskProps): ReactElement {
  return (
    <FixtureShell scope={scope} startOn={startOn} unseen={unseen}>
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
  );
}

export const FindAPage = createPreview({
  layout: 'fullscreen',
  render: () => <Task scope="organization" />,
});

export const PinAPage = createPreview({
  layout: 'fullscreen',
  render: () => <Task scope="target" startOn={{ section: 'Insights', page: 'Operations' }} />,
});

export const TwoTargets = createPreview({
  layout: 'fullscreen',
  render: () => <Task scope="target" startOn={{ section: 'Checks', page: 'Checks' }} />,
});

export const NewActivity = createPreview({
  layout: 'fullscreen',
  render: () => <Task scope="organization" unseen />,
});
