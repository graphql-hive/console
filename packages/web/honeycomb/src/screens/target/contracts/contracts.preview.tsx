import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import type { MenuItems } from '@graphql-hive/honeycomb-primitives';
import { ContractsBlock } from '../../../components/blocks/contracts/contracts-block';
import { Dialog } from '../../../components/floating/dialog/dialog';
import { Sheet } from '../../../components/floating/sheet/sheet';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { ContractForm } from '../../../components/forms/contract-form/contract-form';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import {
  contractRows,
  contracts,
  schemaTags,
  type ContractData,
} from '../../../fixtures/contracts';
import { sheetLabels, toastLabels } from '../../../fixtures/labels';
import { FixtureShell } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Contracts';

const states = ['default', 'none yet', 'view only', 'loading', 'couldn’t load'] as const;
const sheets = ['closed', 'new', 'new, errors', 'edit', 'couldn’t save'] as const;
const dialogs = ['closed', 'delete'] as const;

type Props = {
  state: (typeof states)[number];
  /** The sheet the page opens with. */
  sheet?: (typeof sheets)[number];
  dialog?: (typeof dialogs)[number];
  /** Connect a gateway, in a row's menu: the app opens CDN with that contract picked. */
  onConnect?: (contract: string) => void;
};

const text = contracts;
const words = text.form;

type Editing = {
  id?: string;
  name: string;
  included: string[];
  excluded: string[];
  remove: boolean;
};

const blank: Editing = { name: '', included: [], excluded: [], remove: true };
const editingOf = (row: ContractData): Editing => ({
  id: row.id,
  name: row.name,
  included: [...row.includedTags],
  excluded: [...row.excludedTags],
  remove: row.removeUnreachable,
});

export function Contracts({
  state,
  sheet = 'closed',
  dialog = 'closed',
  onConnect,
}: Props): ReactElement {
  const toasts = useToast();
  const [retried, setRetried] = useState(false);
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const viewOnly = state === 'view only';
  const partner = contractRows[1]!;

  const [rows, setRows] = useState<ContractData[]>(state === 'none yet' ? [] : contractRows);
  const [editing, setEditing] = useState<Editing | undefined>(
    sheet === 'closed'
      ? undefined
      : sheet === 'edit'
        ? editingOf(partner)
        : sheet === 'new, errors'
          ? { ...blank, name: 'partner' }
          : { ...blank, name: 'mobile', included: ['public', 'mobile'] },
  );
  const [asked, setAsked] = useState(sheet === 'new, errors');
  const [busy, setBusy] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [deleting, setDeleting] = useState<ContractData | undefined>(
    dialog === 'delete' ? partner : undefined,
  );
  const [removing, setRemoving] = useState(false);

  const isNew = editing?.id === undefined;
  const typedName = editing?.name.trim();
  const nameTaken = isNew && rows.some(row => row.name === typedName);
  const noTags = editing?.included.length === 0 && editing.excluded.length === 0;
  const change = (next: Partial<Editing>) => setEditing(now => (now ? { ...now, ...next } : now));
  const open = (next: Editing) => {
    setEditing(next);
    setAsked(false);
    setSaveFailed(false);
  };

  const submit = () => {
    setAsked(true);
    if (!editing || !typedName || nameTaken || noTags) {
      return;
    }
    setBusy(true);
    setSaveFailed(false);
    // Nothing is sent: the save ends after a moment.
    window.setTimeout(() => {
      setBusy(false);
      if (sheet === 'couldn’t save') {
        setSaveFailed(true);
        return;
      }
      const name = editing.name.trim();
      const saved = {
        includedTags: editing.included,
        excludedTags: editing.excluded,
        removeUnreachable: editing.remove,
      };
      setRows(now =>
        editing.id
          ? now.map(row => (row.id === editing.id ? { ...row, ...saved } : row))
          : [...now, { id: name, name, created: text.today, ...saved }],
      );
      setEditing(undefined);
      toasts.add({ tone: 'success', title: words[isNew ? 'new' : 'edit'].done(name) });
    }, 700);
  };

  const remove = () => {
    if (!deleting) {
      return;
    }
    setRemoving(true);
    window.setTimeout(() => {
      setRemoving(false);
      setRows(now => now.filter(row => row.id !== deleting.id));
      setDeleting(undefined);
      toasts.add({ tone: 'success', title: text.delete.done(deleting.name) });
    }, 700);
  };

  const menuOf = (row: ContractData): MenuItems => [
    { label: text.menu.connect, onSelect: () => onConnect?.(row.name) },
    ...(viewOnly
      ? []
      : ([
          { label: text.menu.edit, onSelect: () => open(editingOf(row)) },
          { label: text.menu.delete, tone: 'danger', onSelect: () => setDeleting(row) },
        ] satisfies MenuItems)),
  ];

  const kind = isNew ? words.new : words.edit;

  return (
    <FixtureShell
      scope="target"
      startOn={{ section: 'Schema', page: 'Contracts' }}
      action={
        failed
          ? undefined
          : {
              label: text.create,
              disabled: viewOnly || loading,
              disabledTitle: viewOnly ? text.cantCreate.title : undefined,
              disabledReason: viewOnly ? text.cantCreate.reason : undefined,
              onClick: () => open(blank),
            }
      }
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              overline={text.overline}
              title={text.title}
              lede={text.lede}
              docsLink={{ kind: 'external', target: '_blank', rel: 'noreferrer', ...text.docs }}
            />
          }
        >
          <ContractsBlock
            state={failed ? 'error' : loading ? 'loading' : rows.length === 0 ? 'empty' : 'list'}
            contracts={rows.map(row => ({
              ...row,
              unreachable: row.removeUnreachable ? text.unreachable.removed : text.unreachable.kept,
              menu: menuOf(row),
            }))}
            onCreate={viewOnly ? undefined : () => open(blank)}
            onRetry={() => setRetried(true)}
            labels={text.block}
          />
          <Sheet
            fill
            open={editing !== undefined}
            onOpenChange={next => (next || busy ? undefined : setEditing(undefined))}
            title={isNew ? words.new.title : words.edit.title(editing?.name ?? '')}
            description={kind.description}
            labels={sheetLabels}
          >
            {editing ? (
              <ContractForm
                name={{
                  label: words.name,
                  value: editing.name,
                  onValueChange: name => change({ name }),
                  help: kind.nameHelp,
                  error: !asked
                    ? undefined
                    : nameTaken
                      ? words.nameTaken
                      : typedName
                        ? undefined
                        : words.noName,
                  readOnly: !isNew,
                }}
                included={{
                  label: words.included,
                  value: editing.included,
                  onValueChange: included => change({ included }),
                  placeholder: words.placeholder,
                  help: words.tagsHelp,
                  error: asked && noTags ? words.noTags : undefined,
                }}
                excluded={{
                  label: words.excluded,
                  value: editing.excluded,
                  onValueChange: excluded => change({ excluded }),
                  placeholder: words.placeholder,
                }}
                tags={schemaTags}
                removeUnreachable={{
                  label: words.removeUnreachable,
                  checked: editing.remove,
                  onCheckedChange: remove => change({ remove }),
                }}
                error={saveFailed ? words.failed : undefined}
                busy={busy}
                labels={{
                  cancel: words.cancel,
                  submit: kind.submit,
                  suggestions: words.suggestions,
                  remove: words.remove,
                }}
                onCancel={() => setEditing(undefined)}
                onSubmit={submit}
              />
            ) : null}
          </Sheet>
          <Dialog
            open={deleting !== undefined}
            alert
            onOpenChange={next => (next || removing ? undefined : setDeleting(undefined))}
            title={text.delete.title(deleting?.name ?? '')}
            actions={[
              {
                label: text.delete.cancel,
                variant: 'secondary',
                disabled: removing,
                onClick: () => setDeleting(undefined),
              },
              { label: text.delete.submit, variant: 'danger', disabled: removing, onClick: remove },
            ]}
          >
            {text.delete.body}
          </Dialog>
        </PageWide>
      )}
    </FixtureShell>
  );
}

export function TargetContracts(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Contracts {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Contracts, on Page / Wide: a Federation target's contracts. New contract and a
 * row's Edit open the same sheet; Delete confirms first. Nothing is sent: a save or a delete ends
 * after a moment, and the list follows it.
 */
export const ContractsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    sheet: { type: 'radio', options: sheets, default: 'closed' },
    dialog: { type: 'radio', options: dialogs, default: 'closed' },
  }),
  render: values => <TargetContracts key={Object.values(values).join('-')} {...values} />,
});
