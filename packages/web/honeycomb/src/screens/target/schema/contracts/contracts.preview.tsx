import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  Dialog,
  ToastProvider,
  useToast,
  type MenuItems,
} from '@graphql-hive/honeycomb-primitives';
import { ContractsBlock } from '../../../../components/blocks/contracts/contracts-block';
import { Sheet } from '../../../../components/floating/sheet/sheet';
import { ContractForm } from '../../../../components/forms/contract-form/contract-form';
import { PageHead } from '../../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../../components/layouts/page/page';
import { contracts, schemaTags } from '../../../../fixtures/contracts';
import { sheetLabels, toastLabels } from '../../../../fixtures/labels';
import { send, Session, sessionControls, useAnswer } from '../../../../fixtures/nectar';
import {
  contractsTarget,
  createContract,
  DeleteContractDocument,
  TargetContractsDocument,
  toContractRows,
  updateContract,
  type ContractEntry,
  type ContractRefusal,
} from '../../../../fixtures/queries/contracts';
import { FixtureShell, useScreenPlace } from '../../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Schema/Contracts';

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
const editingOf = (row: ContractEntry): Editing => ({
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
  const { organization, project, target: placed, shell } = useScreenPlace('target');
  const selector = { organizationSlug: organization, projectSlug: project, targetSlug: placed };
  const target = contractsTarget(useAnswer(TargetContractsDocument, selector));
  const failed = (state === 'couldn’t load' && !retried) || !target;
  const viewOnly = state === 'view only' || target?.viewerCanModifySettings === false;
  const rows = state === 'none yet' ? [] : toContractRows(target);
  const tags = target?.latestValidSchemaVersion?.tags ?? schemaTags;
  // The contract the Edit sheet and the Delete dialog open on.
  const second = rows[1] ?? rows[0];

  const [editing, setEditing] = useState<Editing | undefined>(
    sheet === 'closed'
      ? undefined
      : sheet === 'edit'
        ? second && editingOf(second)
        : sheet === 'new, errors'
          ? { ...blank, name: second?.name ?? '' }
          : { ...blank, name: 'mobile', included: tags.slice(0, 1) },
  );
  const [refusal, setRefusal] = useState<ContractRefusal>();
  const [asked, setAsked] = useState(sheet === 'new, errors');
  const [busy, setBusy] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [deleting, setDeleting] = useState<ContractEntry | undefined>(
    dialog === 'delete' ? second : undefined,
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
    setRefusal(undefined);
  };

  const submit = () => {
    setAsked(true);
    if (!editing || !typedName || nameTaken || noTags) {
      return;
    }
    setBusy(true);
    setSaveFailed(false);
    setRefusal(undefined);
    window.setTimeout(() => {
      setBusy(false);
      if (sheet === 'couldn’t save') {
        setSaveFailed(true);
        return;
      }
      const name = editing.name.trim();
      const refused = editing.id
        ? updateContract(editing.id, editing)
        : createContract({
            target: { bySelector: selector },
            contractName: name,
            includeTags: editing.included,
            excludeTags: editing.excluded,
            removeUnreachableTypesFromPublicApiSchema: editing.remove,
          });
      if (refused) {
        setRefusal(refused);
        return;
      }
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
      const refused = send(DeleteContractDocument, { input: { contract: { byId: deleting.id } } });
      setDeleting(undefined);
      toasts.add(
        refused
          ? { tone: 'danger', title: refused }
          : { tone: 'success', title: text.delete.done(deleting.name) },
      );
    }, 700);
  };

  const menuOf = (row: ContractEntry): MenuItems => [
    { label: text.menu.connect, onSelect: () => onConnect?.(row.name) },
    ...(viewOnly
      ? []
      : ([{ label: text.menu.edit, onSelect: () => open(editingOf(row)) }] satisfies MenuItems)),
    ...(viewOnly || !row.canDelete
      ? []
      : ([
          { label: text.menu.delete, tone: 'danger', onSelect: () => setDeleting(row) },
        ] satisfies MenuItems)),
  ];

  const kind = isNew ? words.new : words.edit;

  return (
    <FixtureShell
      scope="target"
      startOn={{ section: 'Schema', page: 'Contracts' }}
      {...shell}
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
            contracts={rows.map(({ canDelete, ...row }) => ({
              ...row,
              unreachable: row.removeUnreachable ? text.unreachable.removed : text.unreachable.kept,
              menu: menuOf({ ...row, canDelete }),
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
                        ? refusal?.name
                        : words.noName,
                  readOnly: !isNew,
                }}
                included={{
                  label: words.included,
                  value: editing.included,
                  onValueChange: included => change({ included }),
                  placeholder: words.placeholder,
                  help: words.tagsHelp,
                  error: asked && noTags ? words.noTags : refusal?.tags,
                }}
                excluded={{
                  label: words.excluded,
                  value: editing.excluded,
                  onValueChange: excluded => change({ excluded }),
                  placeholder: words.placeholder,
                }}
                tags={[...tags]}
                removeUnreachable={{
                  label: words.removeUnreachable,
                  checked: editing.remove,
                  onCheckedChange: remove => change({ remove }),
                }}
                error={saveFailed ? words.failed : refusal?.message}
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
 * row's Edit open the same sheet; Delete confirms first. The contracts and the tags on offer are
 * the target's in nectar, and a save or a delete is sent there.
 */
export const ContractsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    sheet: { type: 'radio', options: sheets, default: 'closed' },
    dialog: { type: 'radio', options: dialogs, default: 'closed' },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <TargetContracts key={`${Object.values(values).join('-')} ${viewAs} ${reset}`} {...values} />
    </Session>
  ),
});
