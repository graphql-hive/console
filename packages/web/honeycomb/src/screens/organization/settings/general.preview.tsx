import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Dialog, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { IdBlock } from '../../../components/blocks/settings/id-block';
import { SettingsActionBlock } from '../../../components/blocks/settings/settings-action-block';
import { SlugBlock } from '../../../components/blocks/settings/slug-block';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import { ConfirmForm } from '../../../components/forms/confirm-form/confirm-form';
import { TransferOwnershipForm } from '../../../components/forms/transfer-ownership-form/transfer-ownership-form';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { idBlockLabels, slugBlockLabels, toastLabels } from '../../../fixtures/labels';
import { membership } from '../../../fixtures/membership';
import { send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { organizationSettings } from '../../../fixtures/organization-settings';
import { PlaceNotes, settingsNotesFor } from '../../../fixtures/place-notes';
import { RequestOwnershipTransferDocument } from '../../../fixtures/queries/membership';
import {
  CancelOwnershipTransferDocument,
  DeleteOrganizationDocument,
  LeaveOrganizationDocument,
  OrganizationSettingsDocument,
  signsInThroughProvider,
  toPendingTransfer,
  toTransferOptions,
  UpdateOrganizationSlugDocument,
} from '../../../fixtures/queries/organization-settings';
import { settingsActionBlocks } from '../../../fixtures/settings';
import { FixtureShell, useScreenOrganization } from '../../fixture-shell';
import { SettingsFailed, SettingsHead } from './settings-state';

export const nav: NavPath = 'Screens/Organization/Settings/General';

const states = [
  'owner',
  'transfer pending',
  'view only',
  'single sign-on member',
  'loading',
  'couldn’t load',
] as const;
const dialogs = [
  'none',
  'transfer ownership',
  'cancel transfer',
  'delete organization',
  'leave organization',
] as const;

type DialogName = (typeof dialogs)[number];
type Values = { state: (typeof states)[number]; dialog: DialogName };

const text = organizationSettings;
const page = text.general;
const transfer = membership.members.transfer;

type Candidate = { value: string; label: string; name: string };
type FormProps = { organization: string; onClose: () => void; onDone: () => void };

function TransferFields({
  organization,
  members,
  onClose,
  onDone,
}: Omit<FormProps, 'onDone'> & {
  members: readonly Candidate[];
  onDone: (owner: Candidate) => void;
}): ReactElement {
  const [owner, setOwner] = useState<string | undefined>();
  const [typed, setTyped] = useState('');
  return (
    <TransferOwnershipForm
      owner={{
        label: transfer.owner,
        value: owner,
        onValueChange: setOwner,
        options: [...members],
        help: transfer.ownerHelp,
      }}
      confirm={{
        label: transfer.confirm,
        value: typed,
        onValueChange: setTyped,
        expected: organization,
      }}
      labels={{ cancel: text.cancel, submit: transfer.submit }}
      onCancel={onClose}
      onSubmit={() => {
        const next = members.find(member => member.value === owner);
        if (next) {
          onDone(next);
        }
      }}
    />
  );
}

function DeleteFields({ organization, onClose, onDone }: FormProps): ReactElement {
  const [typed, setTyped] = useState('');
  return (
    <ConfirmForm
      confirm={{
        label: page.delete.confirm,
        value: typed,
        onValueChange: setTyped,
        expected: organization,
      }}
      labels={{ cancel: text.cancel, submit: page.delete.submit }}
      onCancel={onClose}
      onSubmit={onDone}
    />
  );
}

function General({ state, dialog: startDialog }: Values): ReactElement {
  const toasts = useToast();
  const [dialog, setDialog] = useState<DialogName>(startDialog);
  const { organization, shell } = useScreenOrganization();
  const data = useAnswer(OrganizationSettingsDocument, {
    organizationSlug: organization,
  })?.organizationBySlug;
  const reference = { organizationSlug: organization };
  const waiting = toPendingTransfer(data);
  // `owner` is whoever nectar says the viewer is; the other states are drawn, whoever they are.
  const [drawnPending, setDrawnPending] = useState(state === 'transfer pending');
  const pending = drawnPending || waiting !== undefined;
  const [retried, setRetried] = useState(false);
  const [typed, setTyped] = useState({ for: organization, slug: organization });
  const slug = typed.for === organization ? typed.slug : organization;
  const owner = state === 'transfer pending' || (state === 'owner' && data?.me?.isOwner === true);
  const maySlug =
    state === 'transfer pending' || (state === 'owner' && data?.viewerCanModifySlug === true);
  const throughProvider =
    state === 'single sign-on member' ||
    (state === 'owner' && data?.me?.canLeaveOrganization === false && signsInThroughProvider(data));
  const loading = state === 'loading';
  const close = () => setDialog('none');
  // Says what happened: the title when it went through, or why nectar refused it.
  const done = (title: string, refused?: string) => {
    close();
    toasts.add(refused ? { tone: 'danger', title: refused } : { tone: 'success', title });
  };
  const withAction = (key: keyof typeof settingsActionBlocks, onClick: () => void) => {
    const block = settingsActionBlocks[key];
    return {
      ...block,
      actions: 'actions' in block ? block.actions.map(action => ({ ...action, onClick })) : [],
    };
  };

  return (
    <FixtureShell
      scope="organization"
      {...shell}
      startOn={{ section: 'Settings', page: 'General' }}
    >
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={<SettingsHead page="general" />}
          notes={<PlaceNotes notes={settingsNotesFor('organization', { organization })} />}
        >
          {state === 'couldn’t load' && !retried ? (
            <SettingsFailed onRetry={() => setRetried(true)} />
          ) : (
            <Stack gap={6}>
              <IdBlock
                state={loading ? 'loading' : 'default'}
                value={data?.id ?? text.id}
                onCopy={() => {}}
                labels={idBlockLabels}
              />
              <SlugBlock
                state={loading ? 'loading' : maySlug ? 'default' : 'view-only'}
                value={slug}
                onValueChange={next => setTyped({ for: organization, slug: next })}
                onSave={() => {
                  const refused = send(UpdateOrganizationSlugDocument, {
                    input: { organizationSlug: organization, slug },
                  });
                  if (!refused) {
                    shell.onOrganizationChange(slug);
                  }
                  done(page.slugSaved, refused);
                }}
                labels={slugBlockLabels.organization}
              />
              {loading ? null : (
                <>
                  {owner ? (
                    pending ? (
                      <SettingsActionBlock
                        {...withAction('transfer · pending', () => setDialog('cancel transfer'))}
                        {...(waiting
                          ? {
                              description: page.pending(
                                waiting.name,
                                waiting.email,
                                waiting.expires,
                              ),
                            }
                          : {})}
                      />
                    ) : (
                      <SettingsActionBlock
                        {...withAction('transfer · default', () => setDialog('transfer ownership'))}
                      />
                    )
                  ) : null}
                  <SettingsActionBlock
                    {...withAction(
                      owner
                        ? 'leave · owner'
                        : throughProvider
                          ? 'leave · single sign-on'
                          : 'leave · default',
                      () => setDialog('leave organization'),
                    )}
                  />
                  {owner ? (
                    <SettingsActionBlock
                      {...withAction('delete · default', () => setDialog('delete organization'))}
                    />
                  ) : null}
                </>
              )}
            </Stack>
          )}
          <Dialog
            open={dialog === 'transfer ownership'}
            alert
            onOpenChange={next => (next ? undefined : close())}
            title={transfer.title}
            content={
              dialog === 'transfer ownership' ? (
                <TransferFields
                  organization={organization}
                  members={toTransferOptions(data)}
                  onClose={close}
                  onDone={next =>
                    done(
                      page.transferSent(next.name),
                      send(RequestOwnershipTransferDocument, {
                        input: { organizationSlug: organization, userId: next.value },
                      }),
                    )
                  }
                />
              ) : null
            }
          >
            {transfer.description}
          </Dialog>
          <ConfirmDialog
            open={dialog === 'cancel transfer'}
            title={page.cancelTransfer.title}
            labels={{ cancel: page.cancelTransfer.cancel, confirm: page.cancelTransfer.submit }}
            onCancel={close}
            onConfirm={() => {
              setDrawnPending(false);
              done(
                page.cancelTransfer.done,
                waiting
                  ? send(CancelOwnershipTransferDocument, {
                      input: { organization: { bySelector: reference } },
                    })
                  : undefined,
              );
            }}
          >
            {waiting ? page.cancelTransfer.bodyFor(waiting.name) : page.cancelTransfer.body}
          </ConfirmDialog>
          <Dialog
            open={dialog === 'delete organization'}
            alert
            onOpenChange={next => (next ? undefined : close())}
            title={page.delete.title}
            content={
              dialog === 'delete organization' ? (
                <DeleteFields
                  organization={organization}
                  onClose={close}
                  onDone={() =>
                    done(
                      page.delete.done,
                      send(DeleteOrganizationDocument, { selector: reference }),
                    )
                  }
                />
              ) : null
            }
          >
            {page.delete.body}
          </Dialog>
          <ConfirmDialog
            open={dialog === 'leave organization'}
            title={page.leave.title}
            labels={{ cancel: text.cancel, confirm: page.leave.submit }}
            onCancel={close}
            onConfirm={() =>
              done(page.leave.done, send(LeaveOrganizationDocument, { input: reference }))
            }
          >
            {page.leave.body}
          </ConfirmDialog>
        </PageArticle>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Org settings, on Page / Article, with nectar's organization. `owner` shows what
 * the person viewed as may do: the owner has every block, a member sees the slug view only and can
 * leave, and someone from the single sign-on provider (Rafael of northwind) can't. The other states
 * are drawn whoever is viewing. Transfer ownership asks for a member and the slug, then waits;
 * Delete organization asks for the slug. Every change is sent to nectar, so a new slug, leaving or
 * deleting stays until `reset`.
 */
export const SettingsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'owner' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    ...sessionControls,
  }),
  render: ({ state, dialog, ...session }) => (
    <Session {...session}>
      <ToastProvider labels={toastLabels}>
        <General key={`${state} ${dialog}`} state={state} dialog={dialog} />
      </ToastProvider>
    </Session>
  ),
});
