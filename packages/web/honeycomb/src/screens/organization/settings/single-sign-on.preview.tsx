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
import { settingsActionBlocks } from '../../../fixtures/settings';
import { FixtureShell } from '../../fixture-shell';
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

type ProviderSheetProps = {
  mode?: 'connect' | 'edit';
  fails: boolean;
  onClose: () => void;
  onDone: (title: string) => void;
};

function ProviderFields({
  mode = 'connect',
  fails,
  onClose,
  onDone,
}: ProviderSheetProps): ReactElement {
  const editing = mode === 'edit';
  const [values, setValues] = useState(
    editing
      ? { ...providerValues, clientSecret: '' }
      : {
          metadata: '',
          authorization: '',
          token: '',
          userinfo: '',
          clientId: '',
          clientSecret: '',
        },
  );
  const [failed, setFailed] = useState(false);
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
      error={failed ? form.failed : undefined}
      labels={{ cancel: organizationSettings.cancel, submit: text.form[mode].submit }}
      onCancel={onClose}
      onSubmit={() => (fails ? setFailed(true) : onDone(text.form[mode].done))}
    />
  );
}

export function SingleSignOn({ state, dialog: startDialog, saveFails }: Values): ReactElement {
  const toasts = useToast();
  const [dialog, setDialog] = useState<DialogName>(startDialog);
  const [connected, setConnected] = useState(state === 'connected' || state === 'with SCIM');
  const [retried, setRetried] = useState(false);
  const [requireSso, setRequireSso] = useState(true);
  const [rules, setRules] = useState(joiningRules);
  const [role, setRole] = useState<string | undefined>('viewer');
  const [requireScim, setRequireScim] = useState(true);
  const close = () => setDialog('none');
  const saved = () => toasts.add({ tone: 'success', title: text.saved });
  const mode = dialog === 'edit provider' ? 'edit' : 'connect';
  const open = dialog === 'connect a provider' || dialog === 'edit provider';

  const provider =
    state === 'loading'
      ? settingsActionBlocks['provider · loading']
      : connected
        ? {
            ...settingsActionBlocks['provider · connected'],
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
    <FixtureShell scope="organization" startOn={{ section: 'Settings', page: 'Single sign-on' }}>
      {({ toolbar }) => (
        <PageArticle toolbar={toolbar} head={<SettingsHead page="singleSignOn" />}>
          {state === 'no access' ? (
            <NoAccessBlock labels={{ title: text.title, message: text.noAccess }} />
          ) : state === 'couldn’t load' && !retried ? (
            <SettingsFailed onRetry={() => setRetried(true)} />
          ) : (
            <Stack gap={6}>
              <SettingsActionBlock {...provider} />
              {connected && state !== 'loading' ? (
                <>
                  <VerifiedDomainsBlock
                    domains={verifiedDomains}
                    onAdd={() => {}}
                    required={requireSso}
                    onRequiredChange={next => {
                      setRequireSso(next);
                      saved();
                    }}
                    labels={verifiedDomainsLabels}
                  />
                  {state === 'with SCIM' ? (
                    <ScimBlock
                      status={scimBlock.status}
                      baseUrl={scimBlock.baseUrl}
                      required={requireScim}
                      onRequiredChange={next => {
                        setRequireScim(next);
                        saved();
                      }}
                      decisions={scimDecisions}
                      link={{ label: scimBlock.link, href: '#' }}
                      labels={scimLabels}
                    />
                  ) : (
                    <JoiningBlock
                      rules={rules}
                      onRuleChange={(id, on) => {
                        setRules(now => now.map(rule => (rule.id === id ? { ...rule, on } : rule)));
                        saved();
                      }}
                      defaultRole={{
                        ...defaultRoleField,
                        value: role,
                        onValueChange: next => {
                          setRole(next);
                          saved();
                        },
                        options: roleOptions,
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
                fails={saveFails}
                onClose={close}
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
              setConnected(false);
              close();
              toasts.add({ tone: 'success', title: text.disconnect.done });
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
 * provider decides who has an account and the joining rules give way to what it enforces.
 */
export const SingleSignOnScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'connected' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    saveFails: { type: 'boolean', default: false },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <SingleSignOn key={`${values.state} ${values.dialog}`} {...values} />
    </ToastProvider>
  ),
});
