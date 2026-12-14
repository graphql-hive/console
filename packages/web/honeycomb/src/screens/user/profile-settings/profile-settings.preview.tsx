import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { HiddenItemsBlock } from '../../../components/blocks/profile/hidden-items-block';
import {
  PersonalTokensBlock,
  type PersonalTokenOrganization,
} from '../../../components/blocks/profile/personal-tokens-block';
import {
  PreferencesBlock,
  type Preference,
} from '../../../components/blocks/profile/preferences-block';
import { ProfileBlock } from '../../../components/blocks/profile/profile-block';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { accessTokens } from '../../../fixtures/access-tokens';
import { toastLabels } from '../../../fixtures/labels';
import {
  activityPreferences,
  bellPreferences,
  hiddenItems,
  personalTokenOrganizations,
  personalTokensBlockLabels,
  profileSettings,
  type PersonalTokenFixture,
} from '../../../fixtures/profile-settings';
import {
  TokenCreatedDialog,
  TokenSheet,
} from '../../organization/access-tokens/access-tokens-state';
import { PersonalTokenDetailsSheet } from './profile-settings-state';

export const nav: NavPath = 'Screens/User/ProfileSettings';

const states = [
  'default',
  'hidden items empty',
  'tokens loading',
  'tokens couldn’t load',
  'role lost the permission',
  'expired token',
  'long names',
  'loading',
  'couldn’t load',
] as const;
const dialogs = ['none', 'new token', 'token created', 'token details', 'revoke'] as const;

type State = (typeof states)[number];
type DialogName = (typeof dialogs)[number];
type Values = { state: State; dialog: DialogName; saveFails: boolean };

const text = profileSettings;

function organizationsFor(state: State) {
  return personalTokenOrganizations[
    state === 'role lost the permission' || state === 'expired token' || state === 'long names'
      ? state
      : 'list'
  ];
}

type SettingsProps = Values & { onClose?: () => void };

export function ProfileSettings({
  state,
  dialog,
  saveFails,
  onClose,
}: SettingsProps): ReactElement {
  const toasts = useToast();
  const loading = state === 'loading';
  const organizations = organizationsFor(state);
  const first = organizations[0]?.tokens[0];

  const [retried, setRetried] = useState(false);
  const [tokensRetried, setTokensRetried] = useState(false);
  const [saved, setSaved] = useState({ fullName: 'User', displayName: 'User' });
  const [names, setNames] = useState(saved);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bell, setBell] = useState(bellPreferences);
  const [activity, setActivity] = useState(activityPreferences);
  const [shown, setShown] = useState<readonly string[]>([]);
  const [gone, setGone] = useState<readonly string[]>([]);
  const [creating, setCreating] = useState(dialog === 'new token');
  const [created, setCreated] = useState<string | undefined>(
    dialog === 'token created' ? 'Local development' : undefined,
  );
  const [details, setDetails] = useState<PersonalTokenFixture | undefined>(
    dialog === 'token details' ? first : undefined,
  );
  const [revoking, setRevoking] = useState<PersonalTokenFixture | undefined>(
    dialog === 'revoke' ? first : undefined,
  );

  const changed = names.fullName !== saved.fullName || names.displayName !== saved.displayName;
  const missing = (value: string, message: string) =>
    checked && !value.trim() ? message : undefined;

  const save = () => {
    setChecked(true);
    if (!names.fullName.trim() || !names.displayName.trim()) {
      return;
    }
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      if (saveFails) {
        toasts.add({ tone: 'danger', title: text.profile.saveFailed });
        return;
      }
      setSaved(names);
      toasts.add({ tone: 'success', title: text.profile.saved });
    }, 600);
  };

  // A switch takes effect at once, and goes back if the save fails.
  const toggle =
    (set: (update: (now: Preference[]) => Preference[]) => void) => (id: string, on: boolean) => {
      const flip = (to: boolean) =>
        set(now => now.map(entry => (entry.id === id ? { ...entry, on: to } : entry)));
      flip(on);
      if (saveFails) {
        setTimeout(() => {
          flip(!on);
          const title = [...bellPreferences, ...activityPreferences].find(
            entry => entry.id === id,
          )?.title;
          toasts.add({ tone: 'danger', title: text.preferenceFailed(title ?? '') });
        }, 600);
      }
    };

  const tokenOrganizations: PersonalTokenOrganization[] = organizations.map(organization => {
    const tokens = organization.tokens.filter(token => !gone.includes(token.id));
    const expired = tokens.filter(token => token.expired).length;
    return {
      ...organization,
      summary: organization.stopped
        ? text.tokens.stopped(organization.name)
        : organization.canCreate
          ? text.tokens.count(tokens.length, expired)
          : text.tokens.cannotCreate(organization.name),
      action: organization.canCreate
        ? { label: text.tokens.create, onClick: () => setCreating(true) }
        : undefined,
      tokens: tokens.map(token => ({
        ...token,
        menu: {
          label: text.tokens.menu(token.title),
          items: [
            { label: text.tokens.details, onSelect: () => setDetails(token) },
            { type: 'divider' },
            token.expired
              ? {
                  label: text.tokens.remove,
                  tone: 'danger',
                  // An expired token does nothing, so it goes without a confirmation.
                  onSelect: () => {
                    setGone(now => [...now, token.id]);
                    toasts.add({ tone: 'success', title: accessTokens.deleted(token.title) });
                  },
                }
              : { label: text.tokens.revoke, tone: 'danger', onSelect: () => setRevoking(token) },
          ],
        },
      })),
    };
  });

  const hidden = hiddenItems
    .filter(item => !shown.includes(item.id))
    .map(item => ({
      ...item,
      action: {
        label: text.hidden.showAgain,
        onClick: () => {
          setShown(now => [...now, item.id]);
          toasts.add({ tone: 'success', title: text.hidden.shown(item.title) });
        },
      },
    }));

  return (
    <PageArticle
      head={
        <PageHead titleKind="name" overline={text.overline} title={text.title} lede={text.lede} />
      }
      close={{
        label: text.close,
        onClick: onClose ?? (() => toasts.add({ title: text.closed })),
      }}
    >
      {state === 'couldn’t load' && !retried ? (
        <Banner tone="danger" action={{ label: text.retry, onClick: () => setRetried(true) }}>
          {text.failed}
        </Banner>
      ) : (
        // Figma sets this page's blocks 24px apart, inside the layout's 48px rhythm.
        <Stack gap={6}>
          <ProfileBlock
            state={loading ? 'loading' : 'default'}
            fullName={{
              label: text.profile.fullName,
              value: names.fullName,
              onValueChange: fullName => setNames(now => ({ ...now, fullName })),
              error: missing(names.fullName, text.profile.fullNameMissing),
            }}
            displayName={{
              label: text.profile.displayName,
              value: names.displayName,
              onValueChange: displayName => setNames(now => ({ ...now, displayName })),
              error: missing(names.displayName, text.profile.displayNameMissing),
            }}
            onSave={save}
            saveDisabled={!changed || saving}
            labels={text.profile}
          />
          <PreferencesBlock
            state={loading ? 'loading' : 'default'}
            preferences={bell}
            onPreferenceChange={toggle(setBell)}
            labels={text.bell}
          />
          <PreferencesBlock
            state={loading ? 'loading' : 'default'}
            preferences={activity}
            onPreferenceChange={toggle(setActivity)}
            labels={text.activity}
          />
          <PersonalTokensBlock
            state={
              loading || state === 'tokens loading'
                ? 'loading'
                : state === 'tokens couldn’t load' && !tokensRetried
                  ? 'error'
                  : 'list'
            }
            organizations={tokenOrganizations}
            onRetry={() => setTokensRetried(true)}
            labels={personalTokensBlockLabels}
          />
          <HiddenItemsBlock
            state={
              loading
                ? 'loading'
                : state === 'hidden items empty' || hidden.length === 0
                  ? 'empty'
                  : 'list'
            }
            items={hidden}
            labels={text.hidden}
          />
        </Stack>
      )}
      <TokenSheet
        kind="personal"
        open={creating}
        onOpenChange={setCreating}
        onCreated={name => {
          setCreating(false);
          setCreated(name);
        }}
      />
      <TokenCreatedDialog
        open={created !== undefined}
        name={created ?? ''}
        token={profileSettings.tokens.created}
        onCopy={() => toasts.add({ title: accessTokens.created.copied })}
        onDone={() => setCreated(undefined)}
      />
      <PersonalTokenDetailsSheet
        token={details}
        organization={organizations[0]?.name ?? ''}
        onClose={() => setDetails(undefined)}
        onRevoke={
          details?.expired
            ? undefined
            : () => {
                setRevoking(details);
                setDetails(undefined);
              }
        }
      />
      <ConfirmDialog
        open={revoking?.title !== undefined}
        title={accessTokens.revoke.title(revoking?.title ?? '')}
        labels={{ cancel: accessTokens.revoke.cancel, confirm: accessTokens.revoke.submit }}
        onCancel={() => setRevoking(undefined)}
        onConfirm={() => {
          if (revoking) {
            setGone(now => [...now, revoking.id]);
            toasts.add({ tone: 'success', title: accessTokens.revoke.done(revoking.title) });
          }
          setRevoking(undefined);
        }}
      >
        {accessTokens.revoke.body}
      </ConfirmDialog>
    </PageArticle>
  );
}

/**
 * Figma's Screen / Profile settings, on Page / Article with no Header or Sidebar: Close and Escape
 * go back to where the person was. A token's row has a menu for its details and Revoke, Create
 * token opens the four-step sheet with Organization on its first step, and every result is a toast.
 */
export const ProfileSettingsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    /** Not drawn in Figma: saving the names or a switch fails. */
    saveFails: { type: 'boolean', default: false },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <ProfileSettings key={`${values.state} ${values.dialog}`} {...values} />
    </ToastProvider>
  ),
});
