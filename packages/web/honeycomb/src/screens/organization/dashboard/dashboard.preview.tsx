import type { ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { sessionControls, useSession, type SessionValues } from '../../../fixtures/nectar';
import { OrgDashboard } from './dashboard';

export const nav: NavPath = 'Screens/Organization/Dashboard';

function Screen({
  startEditing,
  ...session
}: SessionValues & { startEditing?: boolean }): ReactElement {
  useSession(session);
  return <OrgDashboard startEditing={startEditing} />;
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
