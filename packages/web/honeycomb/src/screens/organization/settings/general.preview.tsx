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
import { membership, membershipMembers } from '../../../fixtures/membership';
import { organizationSettings } from '../../../fixtures/organization-settings';
import { settingsActionBlocks } from '../../../fixtures/settings';
import { FixtureShell } from '../../fixture-shell';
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
const members = membershipMembers
  .filter(member => !member.owner && !member.off)
  .map(member => ({ value: member.id, label: `${member.name} · ${member.email}` }));

type FormProps = { onClose: () => void; onDone: () => void };

function TransferFields({ onClose, onDone }: FormProps): ReactElement {
  const [owner, setOwner] = useState<string | undefined>();
  const [typed, setTyped] = useState('');
  return (
    <TransferOwnershipForm
      owner={{
        label: transfer.owner,
        value: owner,
        onValueChange: setOwner,
        options: members,
        help: transfer.ownerHelp,
      }}
      confirm={{
        label: transfer.confirm,
        value: typed,
        onValueChange: setTyped,
        expected: text.organization,
      }}
      labels={{ cancel: text.cancel, submit: transfer.submit }}
      onCancel={onClose}
      onSubmit={onDone}
    />
  );
}

function DeleteFields({ onClose, onDone }: FormProps): ReactElement {
  const [typed, setTyped] = useState('');
  return (
    <ConfirmForm
      confirm={{
        label: page.delete.confirm,
        value: typed,
        onValueChange: setTyped,
        expected: text.organization,
      }}
      labels={{ cancel: text.cancel, submit: page.delete.submit }}
      onCancel={onClose}
      onSubmit={onDone}
    />
  );
}

export function General({ state, dialog: startDialog }: Values): ReactElement {
  const toasts = useToast();
  const [dialog, setDialog] = useState<DialogName>(startDialog);
  const [pending, setPending] = useState(state === 'transfer pending');
  const [retried, setRetried] = useState(false);
  const [slug, setSlug] = useState(text.organization);
  const owner = state === 'owner' || state === 'transfer pending';
  const loading = state === 'loading';
  const close = () => setDialog('none');
  const done = (title: string) => {
    close();
    toasts.add({ tone: 'success', title });
  };
  const withAction = (key: keyof typeof settingsActionBlocks, onClick: () => void) => {
    const block = settingsActionBlocks[key];
    return {
      ...block,
      actions: 'actions' in block ? block.actions.map(action => ({ ...action, onClick })) : [],
    };
  };

  return (
    <FixtureShell scope="organization" startOn={{ section: 'Settings', page: 'General' }}>
      {({ toolbar }) => (
        <PageArticle toolbar={toolbar} head={<SettingsHead page="general" />}>
          {state === 'couldn’t load' && !retried ? (
            <SettingsFailed onRetry={() => setRetried(true)} />
          ) : (
            <Stack gap={6}>
              <IdBlock
                state={loading ? 'loading' : 'default'}
                value={text.id}
                onCopy={() => {}}
                labels={idBlockLabels}
              />
              <SlugBlock
                state={loading ? 'loading' : owner ? 'default' : 'view-only'}
                value={slug}
                onValueChange={setSlug}
                onSave={() => toasts.add({ tone: 'success', title: page.slugSaved })}
                labels={slugBlockLabels.organization}
              />
              {loading ? null : (
                <>
                  {owner ? (
                    pending ? (
                      <SettingsActionBlock
                        {...withAction('transfer · pending', () => setDialog('cancel transfer'))}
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
                        : state === 'single sign-on member'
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
                  onClose={close}
                  onDone={() => {
                    setPending(true);
                    done(page.transferSent('Mira Patel'));
                  }}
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
              setPending(false);
              done(page.cancelTransfer.done);
            }}
          >
            {page.cancelTransfer.body}
          </ConfirmDialog>
          <Dialog
            open={dialog === 'delete organization'}
            alert
            onOpenChange={next => (next ? undefined : close())}
            title={page.delete.title}
            content={
              dialog === 'delete organization' ? (
                <DeleteFields onClose={close} onDone={() => done(page.delete.done)} />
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
            onConfirm={() => done(page.leave.done)}
          >
            {page.leave.body}
          </ConfirmDialog>
        </PageArticle>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Org settings, on Page / Article. `owner` has every block; a member sees the slug
 * view only and can leave; someone from the single sign-on provider can't. Transfer ownership asks
 * for a member and the slug, then waits; Delete organization asks for the slug.
 */
export const SettingsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'owner' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <General key={`${values.state} ${values.dialog}`} {...values} />
    </ToastProvider>
  ),
});
