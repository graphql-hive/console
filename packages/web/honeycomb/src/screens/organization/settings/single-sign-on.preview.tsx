import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { SettingsActionBlock } from '../../../components/blocks/settings/settings-action-block';
import { JoiningBlock } from '../../../components/blocks/single-sign-on/joining-block';
import { ScimBlock } from '../../../components/blocks/single-sign-on/scim-block';
import { VerifiedDomainsBlock } from '../../../components/blocks/single-sign-on/verified-domains-block';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import { Sheet } from '../../../components/floating/sheet/sheet';
import { ProviderForm } from '../../../components/forms/provider-form/provider-form';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { sheetLabels, toastLabels } from '../../../fixtures/labels';
import { roleOptions } from '../../../fixtures/membership';
import { send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  defaultRoleField,
  joiningLabels,
  joiningRules,
  organizationSettings,
  providerValues,
  scimBlock,
  scimDecisions,
  scimLabels,
  verifiedDomains,
  verifiedDomainsLabels,
} from '../../../fixtures/organization-settings';
import { PlaceNotes, settingsNotesFor } from '../../../fixtures/place-notes';
import {
  ConnectProviderDocument,
  DisconnectProviderDocument,
  OrganizationSingleSignOnDocument,
  ruleField,
  toDefaultRoleOptions,
  toDomains,
  toJoiningRules,
  toScimDecisions,
  UpdateDefaultRoleDocument,
  UpdateProviderDocument,
  UpdateSignInRulesDocument,
  VerifyDomainDocument,
} from '../../../fixtures/queries/sso';
import { settingsActionBlocks } from '../../../fixtures/settings';
import { FixtureShell, useScreenOrganization } from '../../fixture-shell';
import { SettingsFailed, SettingsHead } from './settings-state';

export const nav: NavPath = 'Screens/Organization/Settings/SingleSignOn';

const states = [
  'connected',
  'not connected',
  'with SCIM',
  'loading',
  'couldn’t load',
  'no access',
] as const;
const dialogs = ['none', 'connect a provider', 'edit provider', 'disconnect'] as const;

type DialogName = (typeof dialogs)[number];
type Values = { state: (typeof states)[number]; dialog: DialogName; saveFails: boolean };

const text = organizationSettings.singleSignOn;
const form = text.form;

type ProviderValues = typeof providerValues & { clientSecret: string };

type ProviderSheetProps = {
  mode?: 'connect' | 'edit';
  /** The provider's own values to edit, when nectar has one. */
  start?: Omit<ProviderValues, 'clientSecret'>;
  fails: boolean;
  onClose: () => void;
  /** Saves the provider as filled in. Answers with why it wasn't saved, if it wasn't. */
  onSave: (values: ProviderValues) => string | void;
  onDone: (title: string) => void;
};

function ProviderFields({
  mode = 'connect',
  start,
  fails,
  onClose,
  onSave,
  onDone,
}: ProviderSheetProps): ReactElement {
  const editing = mode === 'edit';
  const [values, setValues] = useState<ProviderValues>(
    editing
      ? { ...(start ?? providerValues), clientSecret: '' }
      : {
          metadata: '',
          authorization: '',
          token: '',
          userinfo: '',
          clientId: '',
          clientSecret: '',
        },
  );
  const [failed, setFailed] = useState<string | boolean>(false);
  const field = (key: keyof typeof values, placeholder?: string) => ({
    label: form[key],
    value: values[key],
    placeholder,
    onValueChange: (value: string) =>
      setValues(now =>
        // The app reads the discovery document; here the three endpoints fill at once.
        key === 'metadata' && value === providerValues.metadata
          ? { ...now, ...providerValues }
          : { ...now, [key]: value },
      ),
  });

  return (
    <ProviderForm
      metadata={{ ...field('metadata', providerValues.metadata), help: form.metadataHelp }}
      authorization={field('authorization', providerValues.authorization)}
      token={field('token', providerValues.token)}
      userinfo={field('userinfo', providerValues.userinfo)}
      clientId={field('clientId', form.clientId)}
      clientSecret={field('clientSecret', form.clientSecret)}
      // Figma draws no failed request: the Form's error line is a stand-in.
      error={typeof failed === 'string' ? failed : failed ? form.failed : undefined}
      labels={{ cancel: organizationSettings.cancel, submit: text.form[mode].submit }}
      onCancel={onClose}
      onSubmit={() => {
        const refused = fails ? true : onSave(values);
        if (refused) {
          setFailed(refused);
        } else {
          onDone(text.form[mode].done);
        }
      }}
    />
  );
}

function SingleSignOn({ state, dialog: startDialog, saveFails }: Values): ReactElement {
  const toasts = useToast();
  const [dialog, setDialog] = useState<DialogName>(startDialog);
  const { organization, shell } = useScreenOrganization();
  const data = useAnswer(OrganizationSingleSignOnDocument, {
    organizationSlug: organization,
  })?.organizationBySlug;
  const noAccess = state === 'no access' || data?.viewerCanManageOIDCIntegration === false;
  const [connected, setConnected] = useState(state === 'connected' || state === 'with SCIM');
  // Nectar's provider when the organization has one. Without one, the connected states are drawn.
  const real = connected ? (data?.oidcIntegration ?? undefined) : undefined;
  const host = real ? new URL(real.authorizationEndpoint).host : undefined;
  const [retried, setRetried] = useState(false);
  const [drawnRequireSso, setDrawnRequireSso] = useState(true);
  const [drawnRules, setDrawnRules] = useState(joiningRules);
  const [drawnRole, setDrawnRole] = useState<string | undefined>('viewer');
  const [drawnRequireScim, setDrawnRequireScim] = useState(true);
  const close = () => setDialog('none');
  // Says a setting was saved, or why nectar refused it.
  const saved = (refused?: string) =>
    toasts.add(
      refused ? { tone: 'danger', title: refused } : { tone: 'success', title: text.saved },
    );
  const restrict = (change: {
    oidcUserJoinOnly?: boolean;
    oidcUserAccessOnly?: boolean;
    requireInvitation?: boolean;
    userProvisioningRequired?: boolean;
    oidcForVerifiedDomainsRequired?: boolean;
  }) =>
    real
      ? send(UpdateSignInRulesDocument, { input: { oidcIntegrationId: real.id, ...change } })
      : undefined;
  const domains = real
    ? toDomains(real).map(({ pending, ...domain }) => ({
        ...domain,
        action: pending
          ? {
              label: 'Verify',
              onClick: () =>
                saved(send(VerifyDomainDocument, { input: { oidcDomainId: domain.id } })),
            }
          : { label: 'Manage', onClick: () => {} },
      }))
    : verifiedDomains;
  const withScim = state === 'with SCIM' || (real !== undefined && data?.viewerCanManageSCIM);
  const mode = dialog === 'edit provider' ? 'edit' : 'connect';
  const open = dialog === 'connect a provider' || dialog === 'edit provider';

  const provider =
    state === 'loading'
      ? settingsActionBlocks['provider · loading']
      : connected
        ? {
            ...settingsActionBlocks['provider · connected'],
            ...(host ? { description: text.through(host) } : {}),
            actions: [
              {
                ...settingsActionBlocks['provider · connected'].actions[0],
                onClick: () => setDialog('edit provider'),
              },
              {
                ...settingsActionBlocks['provider · connected'].actions[1],
                onClick: () => setDialog('disconnect'),
              },
            ],
          }
        : {
            ...settingsActionBlocks['provider · not connected'],
            actions: settingsActionBlocks['provider · not connected'].actions.map(action => ({
              ...action,
              onClick: () => setDialog('connect a provider'),
            })),
          };

  return (
    <FixtureShell
      scope="organization"
      {...shell}
      startOn={{ section: 'Settings', page: 'Single sign-on' }}
    >
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={<SettingsHead page="singleSignOn" />}
          notes={<PlaceNotes notes={settingsNotesFor('organization', { organization })} />}
        >
          {noAccess ? (
            <NoAccessBlock labels={{ title: text.title, message: text.noAccess }} />
          ) : state === 'couldn’t load' && !retried ? (
            <SettingsFailed onRetry={() => setRetried(true)} />
          ) : (
            <Stack gap={6}>
              <SettingsActionBlock {...provider} />
              {connected && state !== 'loading' ? (
                <>
                  <VerifiedDomainsBlock
                    domains={domains}
                    // Figma draws the Add domain button and not what it opens.
                    onAdd={() => {}}
                    required={real ? real.oidcForVerifiedDomainsRequired : drawnRequireSso}
                    onRequiredChange={next => {
                      setDrawnRequireSso(next);
                      saved(restrict({ oidcForVerifiedDomainsRequired: next }));
                    }}
                    labels={verifiedDomainsLabels}
                  />
                  {withScim ? (
                    <ScimBlock
                      status={
                        host
                          ? { ...scimBlock.status, label: text.receiving(host) }
                          : scimBlock.status
                      }
                      baseUrl={scimBlock.baseUrl}
                      required={real ? real.userProvisioningRequired : drawnRequireScim}
                      onRequiredChange={next => {
                        setDrawnRequireScim(next);
                        saved(restrict({ userProvisioningRequired: next }));
                      }}
                      decisions={real ? toScimDecisions(data) : scimDecisions}
                      link={{ label: scimBlock.link, href: '#' }}
                      labels={scimLabels}
                    />
                  ) : (
                    <JoiningBlock
                      rules={real ? toJoiningRules(real) : drawnRules}
                      onRuleChange={(id, on) => {
                        setDrawnRules(now =>
                          now.map(rule => (rule.id === id ? { ...rule, on } : rule)),
                        );
                        saved(restrict({ [ruleField(id)]: on }));
                      }}
                      defaultRole={{
                        ...defaultRoleField,
                        value: real ? real.defaultMemberRole.id : drawnRole,
                        onValueChange: next => {
                          setDrawnRole(next);
                          saved(
                            real && next
                              ? send(UpdateDefaultRoleDocument, {
                                  input: { oidcIntegrationId: real.id, defaultMemberRoleId: next },
                                })
                              : undefined,
                          );
                        },
                        options: real ? toDefaultRoleOptions(data) : roleOptions,
                      }}
                      labels={joiningLabels}
                    />
                  )}
                </>
              ) : null}
            </Stack>
          )}
          <Sheet
            fill
            open={open}
            onOpenChange={next => (next ? undefined : close())}
            title={form[mode].title}
            description={form[mode].description}
            labels={sheetLabels}
          >
            {open ? (
              <ProviderFields
                mode={mode}
                start={
                  real
                    ? {
                        metadata: '',
                        authorization: real.authorizationEndpoint,
                        token: real.tokenEndpoint,
                        userinfo: real.userinfoEndpoint,
                        clientId: real.clientId,
                      }
                    : undefined
                }
                fails={saveFails}
                onClose={close}
                // A provider goes to nectar when it is new there, or when nectar's own is edited.
                onSave={values => {
                  const endpoints = {
                    authorizationEndpoint: values.authorization,
                    tokenEndpoint: values.token,
                    userinfoEndpoint: values.userinfo,
                    clientId: values.clientId,
                  };
                  if (real) {
                    return send(UpdateProviderDocument, {
                      input: {
                        oidcIntegrationId: real.id,
                        ...endpoints,
                        clientSecret: values.clientSecret || undefined,
                      },
                    });
                  }
                  if (mode === 'connect' && data && !data.oidcIntegration) {
                    return send(ConnectProviderDocument, {
                      input: {
                        organizationId: data.id,
                        ...endpoints,
                        clientSecret: values.clientSecret,
                        additionalScopes: [],
                      },
                    });
                  }
                }}
                onDone={title => {
                  setConnected(true);
                  close();
                  toasts.add({ tone: 'success', title });
                }}
              />
            ) : null}
          </Sheet>
          <ConfirmDialog
            open={dialog === 'disconnect'}
            title={text.disconnect.title}
            labels={{ cancel: organizationSettings.cancel, confirm: text.disconnect.submit }}
            onCancel={close}
            onConfirm={() => {
              const refused = real
                ? send(DisconnectProviderDocument, { input: { oidcIntegrationId: real.id } })
                : undefined;
              setConnected(refused !== undefined);
              close();
              toasts.add(
                refused
                  ? { tone: 'danger', title: refused }
                  : { tone: 'success', title: text.disconnect.done },
              );
            }}
          >
            {text.disconnect.body}
          </ConfirmDialog>
        </PageArticle>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Org settings, Single sign-on, on Page / Article: the OpenID Connect provider,
 * and once it is connected the verified domains and who may join. With SCIM on, the identity
 * provider decides who has an account and the joining rules give way to what it enforces. Only
 * northwind has a provider and SCIM in nectar: view as Ines, its owner, and every switch, the
 * default role, Verify, Edit provider and Disconnect are sent to nectar. In acme the connected
 * states are the drawn frames, and Connect a provider from `not connected` makes a real one.
 */
export const SingleSignOnScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'connected' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    saveFails: { type: 'boolean', default: false },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <ToastProvider labels={toastLabels}>
        <SingleSignOn key={`${values.state} ${values.dialog}`} {...values} />
      </ToastProvider>
    </Session>
  ),
});
