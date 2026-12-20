import type { ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { sessionControls, useSession, type SessionValues } from '../../../fixtures/nectar';
import { OrgDashboard } from './dashboard';

export const nav: NavPath = 'Screens/Organization/Dashboard';

function Screen({
  startEditing,
  everyBlock,
  ...session
}: SessionValues & { startEditing?: boolean; everyBlock?: boolean }): ReactElement {
  useSession(session);
  return <OrgDashboard startEditing={startEditing} everyBlock={everyBlock} />;
}

/**
 * Figma's Screen / Org dashboard: the organization's home. `viewAs` answers as another member of
 * acme or of northwind, and flipping `reset` forgets everything changed so far.
 */
export const Dashboard = createPreview({
  layout: 'fullscreen',
  controls: defineControls(sessionControls),
  render: values => <Screen {...values} />,
});

/** Figma's Org dashboard · Edit layout. */
export const EditLayout = createPreview({
  layout: 'fullscreen',
  controls: defineControls(sessionControls),
  render: values => <Screen {...values} startEditing />,
});

/**
 * One of every block of the catalog on one page, to see them side by side. The layout is held on
 * the page, so the viewer's own dashboard is left as it is.
 */
export const EveryBlock = createPreview({
  layout: 'fullscreen',
  controls: defineControls(sessionControls),
  render: values => <Screen {...values} everyBlock />,
});
