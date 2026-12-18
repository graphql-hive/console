import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { SettingsActionBlock } from '../../../components/blocks/settings/settings-action-block';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { toastLabels } from '../../../fixtures/labels';
import { send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { organizationSettings } from '../../../fixtures/organization-settings';
import { PlaceNotes, settingsNotesFor } from '../../../fixtures/place-notes';
import {
  DisconnectGitHubDocument,
  DisconnectSlackDocument,
  OrganizationSettingsDocument,
} from '../../../fixtures/queries/organization-settings';
import { settingsActionBlocks } from '../../../fixtures/settings';
import { FixtureShell, useScreenOrganization } from '../../fixture-shell';
import { SettingsFailed, SettingsHead } from './settings-state';

export const nav: NavPath = 'Screens/Organization/Settings/Integrations';

const states = ['connected', 'nothing connected', 'view only', 'loading', 'couldn’t load'] as const;
const dialogs = ['none', 'disconnect GitHub', 'disconnect Slack'] as const;
const services = ['GitHub', 'Slack'] as const;

type Service = (typeof services)[number];
type Values = { state: (typeof states)[number]; dialog: (typeof dialogs)[number] };

const text = organizationSettings.integrations;

function Integrations({ state, dialog }: Values): ReactElement {
  const toasts = useToast();
  const { organization, shell } = useScreenOrganization();
  const data = useAnswer(OrganizationSettingsDocument, {
    organizationSlug: organization,
  })?.organizationBySlug;
  // The API has no mutation that connects: the app sends the person to the service and back.
  const [connectedHere, setConnectedHere] = useState<readonly Service[]>([]);
  const asked: readonly Service[] = [
    ...(data?.hasGitHubIntegration ? (['GitHub'] as const) : []),
    ...(data?.hasSlackIntegration ? (['Slack'] as const) : []),
  ];
  const connected = state === 'nothing connected' ? connectedHere : [...asked, ...connectedHere];
  const may = {
    GitHub: data?.viewerCanModifyGitHubIntegration !== false,
    Slack: data?.viewerCanModifySlackIntegration !== false,
  };
  const repositories = data?.gitHubIntegration?.repositories.length;
  const [leaving, setLeaving] = useState<Service | undefined>(
    dialog === 'disconnect GitHub' ? 'GitHub' : dialog === 'disconnect Slack' ? 'Slack' : undefined,
  );
  const [retried, setRetried] = useState(false);

  const block = (service: Service) => {
    const key = service.toLowerCase() as 'github' | 'slack';
    if (state === 'loading') {
      return settingsActionBlocks[`${key} · loading`];
    }
    if (state === 'view only' || !may[service]) {
      return settingsActionBlocks[`${key} · view only`];
    }
    if (!connected.includes(service)) {
      const shown = settingsActionBlocks[`${key} · not connected`];
      return {
        ...shown,
        actions: shown.actions.map(action => ({
          ...action,
          // The app sends the person to the service and back.
          onClick: () => {
            setConnectedHere(now => [...now, service]);
            toasts.add({ tone: 'success', title: text.connected(service) });
          },
        })),
      };
    }
    const shown = settingsActionBlocks[`${key} · connected`];
    return {
      ...shown,
      ...(service === 'GitHub' && repositories !== undefined && asked.includes(service)
        ? { description: text.gitHub(repositories) }
        : {}),
      actions: shown.actions.map(action =>
        'variant' in action && action.variant === 'danger'
          ? { ...action, onClick: () => setLeaving(service) }
          : action,
      ),
    };
  };

  return (
    <FixtureShell
      scope="organization"
      {...shell}
      startOn={{ section: 'Settings', page: 'Integrations' }}
    >
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={<SettingsHead page="integrations" />}
          notes={<PlaceNotes notes={settingsNotesFor('organization', { organization })} />}
        >
          {state === 'couldn’t load' && !retried ? (
            <SettingsFailed onRetry={() => setRetried(true)} />
          ) : (
            <Stack gap={6}>
              {services.map(service => (
                <SettingsActionBlock key={service} {...block(service)} />
              ))}
            </Stack>
          )}
          <ConfirmDialog
            open={leaving !== undefined}
            title={text.disconnect.title(leaving ?? '')}
            labels={{
              cancel: organizationSettings.cancel,
              confirm: text.disconnect.submit(leaving ?? ''),
            }}
            onCancel={() => setLeaving(undefined)}
            onConfirm={() => {
              const input = { organizationSlug: organization };
              const refused =
                leaving && asked.includes(leaving)
                  ? leaving === 'GitHub'
                    ? send(DisconnectGitHubDocument, { input })
                    : send(DisconnectSlackDocument, { input })
                  : undefined;
              setConnectedHere(now => now.filter(service => service !== leaving));
              setLeaving(undefined);
              toasts.add(
                refused
                  ? { tone: 'danger', title: refused }
                  : { tone: 'success', title: text.disconnect.done(leaving ?? '') },
              );
            }}
          >
            {leaving ? text.disconnect.body[leaving] : ''}
          </ConfirmDialog>
        </PageArticle>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Org settings, Integrations, on Page / Article: the GitHub and Slack connections,
 * one each for the whole organization, as nectar has them. Disconnecting is sent to nectar;
 * connecting is only kept here, since the app does it at the service. Someone without the
 * permission sees the state and why the button is off.
 */
export const IntegrationsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'connected' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    ...sessionControls,
  }),
  render: ({ state, dialog, ...session }) => (
    <Session {...session}>
      <ToastProvider labels={toastLabels}>
        <Integrations key={`${state} ${dialog}`} state={state} dialog={dialog} />
      </ToastProvider>
    </Session>
  ),
});
