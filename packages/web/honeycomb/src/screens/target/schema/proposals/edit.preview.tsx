import { useState, type ReactElement } from 'react';
import { parse, print } from 'graphql';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  Banner,
  SegmentedControl,
  ToastProvider,
  useToast,
} from '@graphql-hive/honeycomb-primitives';
import { SubgraphPicker } from '../../../../components/blocks/history/subgraph-picker';
import { NoAccessBlock } from '../../../../components/blocks/no-access-block/no-access-block';
import { NewSubgraphFields } from '../../../../components/blocks/proposals/new-subgraph-fields';
import { ProposalDetails } from '../../../../components/blocks/proposals/proposal-details';
import {
  SchemaEditor,
  type SchemaEditorView,
} from '../../../../components/data/schema-diff/schema-editor';
import { ControlsRow } from '../../../../components/layouts/controls-row/controls-row';
import { PageHead } from '../../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../../components/layouts/page/page';
import { version, versionSubgraphLists } from '../../../../fixtures/history';
import { toastLabels } from '../../../../fixtures/labels';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../../fixtures/nectar';
import {
  newSubgraphDraft,
  proposal,
  proposalEditor,
  proposalScenes,
  proposalSdl,
  type ProposalSceneName,
} from '../../../../fixtures/proposals';
import { proposalIdFor, toLiveProposal } from '../../../../fixtures/queries/proposal-scene';
import {
  CreateSchemaProposalDocument,
  ProposeSchemaDocument,
  SchemaProposalDocument,
  SchemaProposalsDocument,
} from '../../../../fixtures/queries/proposals';
import {
  SchemaVersionDocument,
  SchemaVersionsDocument,
} from '../../../../fixtures/queries/schema-history';
import { ShellDocument } from '../../../../fixtures/queries/shell';
import { toLiveVersion } from '../../../../fixtures/queries/version-scene';
import { schemaProjects, type SchemaProject } from '../../../../fixtures/schema';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Schema/Proposals/Edit';

const modes = ['new', 'edit'] as const;
const states = [
  'default',
  'new subgraph',
  'nothing changed',
  'saving',
  'couldn’t save',
  'no access',
  'loading',
  'couldn’t load',
] as const;
const views = ['edit', 'changes'] as const;

type Props = {
  /** A proposal being written, or one being edited. */
  mode: (typeof modes)[number];
  state: (typeof states)[number];
  project: SchemaProject;
  /** What the editor opens on. */
  view?: SchemaEditorView;
  /** The proposal `edit` opens, where `proposalId` names none: the first at this scene's stage. */
  proposal?: ProposalSceneName;
  /** The proposal `edit` opens, as a router has it in the address. */
  proposalId?: string;
  /** Where the link above the head goes. */
  backLink?: FixtureLink;
  /** Discard: the app leaves the page. Without it the page starts over. */
  onDiscard?: () => void;
  /** After the save: the app opens the proposal. A proposal nectar made comes with its id. */
  onSaved?: (proposalId?: string) => void;
};

type Added = { id: string; name: string; url: string };

const text = proposalEditor;
const editorHeight = 560;
const everySubgraph = versionSubgraphLists({ subgraphs: [] }).unchanged.map(entry => entry.name);

/** How many lines only one side has. The editor's bar shows it in both views. */
function lineChanges(before: string, after: string): { added: number; removed: number } {
  const left = new Map<string, number>();
  for (const line of before === '' ? [] : before.split('\n')) {
    left.set(line, (left.get(line) ?? 0) + 1);
  }
  let added = 0;
  for (const line of after === '' ? [] : after.split('\n')) {
    const waiting = left.get(line) ?? 0;
    if (waiting > 0) {
      left.set(line, waiting - 1);
    } else {
      added += 1;
    }
  }
  return { added, removed: [...left.values()].reduce((sum, count) => sum + count, 0) };
}

function Editing({
  mode,
  state,
  project: givenProject,
  view: givenView = 'edit',
  proposal: sceneName = 'draft',
  proposalId,
  backLink,
  onDiscard,
  onSaved,
}: Props & { onDiscard: () => void }): ReactElement {
  const toasts = useToast();
  const at = useScreenPlace('target');
  const reference = {
    bySelector: {
      organizationSlug: at.organization,
      projectSlug: at.project,
      targetSlug: at.target,
    },
  };
  const listVariables = { input: { target: reference }, first: 200 };
  const listed = useAnswer(SchemaProposalsDocument, listVariables);
  const me = useAnswer(ShellDocument)?.me?.displayName ?? '';
  const serving = useAnswer(SchemaVersionsDocument, { target: reference, first: 1 })?.target
    ?.latestValidSchemaVersion?.id;
  // What the target serves now is what a proposal changes.
  const served = toLiveVersion(
    useAnswer(SchemaVersionDocument, { target: reference, id: serving ?? '' })?.target,
    nectar.now,
  );
  const editing = toLiveProposal(
    useAnswer(SchemaProposalDocument, {
      id: mode === 'edit' ? (proposalId ?? proposalIdFor(listed, sceneName) ?? '') : '',
    })?.schemaProposal,
    nectar.now,
  );
  // Without a served schema, or a proposal of nectar's to edit, the page is Figma's frame.
  const live = served !== undefined && (mode === 'new' || editing !== undefined);
  const monolith = live ? served.monolith : givenProject === 'monolith';
  const project: SchemaProject = !live
    ? givenProject
    : monolith
      ? 'monolith'
      : givenProject === 'monolith'
        ? 'federation'
        : givenProject;
  const scene = (live ? editing?.scene : undefined) ?? proposalScenes[sceneName];
  const [retried, setRetried] = useState(false);
  const loading = state === 'loading';
  const missing = mode === 'edit' && proposalId !== undefined && !editing;
  const failed = (state === 'couldn’t load' && !retried) || missing;
  const adding = state === 'new subgraph' && mode === 'new' && !monolith;

  const sdl = monolith ? proposalSdl.schema : proposalSdl.subgraph;
  const names = live
    ? Object.keys(served.subgraphSdl).filter(name => served.subgraphSdl[name]!.after !== '')
    : monolith
      ? ['schema']
      : everySubgraph;
  const beforeOf = (name: string) => (live ? (served.subgraphSdl[name]?.after ?? '') : sdl.before);
  const startsEdited = live
    ? Object.keys(editing?.sdl ?? {})
    : monolith
      ? ['schema']
      : mode === 'edit'
        ? scene.subgraphs.map(entry => entry.name)
        : ['users'];

  const [title, setTitle] = useState(
    mode === 'edit' ? scene.title : adding ? newSubgraphDraft.title : '',
  );
  const [description, setDescription] = useState(
    mode === 'edit' ? scene.description : adding ? newSubgraphDraft.description : '',
  );
  const [drafts, setDrafts] = useState<Record<string, string>>(() => ({
    ...(state === 'nothing changed' && mode === 'new'
      ? {}
      : Object.fromEntries(
          startsEdited.map(name => [name, live ? (editing?.sdl[name]?.after ?? '') : sdl.after]),
        )),
    ...(adding ? { 'new-0': newSubgraphDraft.sdl } : {}),
  }));
  const [added, setAdded] = useState<Added[]>(
    adding
      ? [{ id: 'new-0', name: newSubgraphDraft.name, url: newSubgraphDraft.url }]
      : // A subgraph the proposal brings in is not in what the target serves.
        startsEdited
          .filter(name => live && !names.includes(name))
          .map(name => ({ id: name, name, url: '' })),
  );
  const [picked, setPicked] = useState(adding ? 'new-0' : (startsEdited[0] ?? names[0]!));
  const [view, setView] = useState<SchemaEditorView>(givenView);
  const [query, setQuery] = useState('');
  const [unchangedOpen, setUnchangedOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState(state === 'saving');

  const isEdited = (name: string) => (drafts[name] ?? beforeOf(name)) !== beforeOf(name);
  const matches = <T extends { name: string }>(entries: readonly T[]) =>
    entries.filter(entry => entry.name.toLowerCase().includes(query.trim().toLowerCase()));
  const newName = text.newSubgraph(project);
  const changed = [
    ...names.filter(isEdited).map(name => ({ id: name, name, tag: text.tags.edited })),
    ...added.map(entry => ({ id: entry.id, name: entry.name || newName, tag: text.tags.added })),
  ];
  const unchanged = names.filter(name => !isEdited(name)).map(name => ({ id: name, name }));
  const pickedNew = added.find(entry => entry.id === picked);
  const pickedChanged = changed.some(entry => entry.id === picked);

  const before = pickedNew ? '' : beforeOf(picked);
  const value = drafts[picked] ?? before;
  const write = (next: string) => {
    setTouched(true);
    setDrafts(now => ({ ...now, [picked]: next }));
  };
  const setField = (field: 'name' | 'url', next: string) => {
    setTouched(true);
    setAdded(now => now.map(entry => (entry.id === picked ? { ...entry, [field]: next } : entry)));
  };
  const nameTaken =
    pickedNew !== undefined &&
    pickedNew.name.trim() !== '' &&
    (names.includes(pickedNew.name.trim()) ||
      added.some(other => other.id !== pickedNew.id && other.name === pickedNew.name));

  // The API takes a proposal's schemas as checks, one for each subgraph that isn't as the
  // proposal last had it. An edit's title and description have no mutation to go in.
  const proposed = (name: string) => editing?.sdl[name]?.after ?? beforeOf(name);
  const schemas = [
    ...names
      .filter(name => drafts[name] !== undefined && drafts[name] !== proposed(name))
      .map(name => ({ service: monolith ? '' : name, sdl: drafts[name]!, url: undefined })),
    ...added
      .filter(entry => drafts[entry.id] !== editing?.sdl[entry.id]?.after)
      .map(entry => ({
        service: entry.name.trim(),
        sdl: drafts[entry.id] ?? '',
        url: entry.url.trim() || undefined,
      })),
  ];
  const unnamed = added.find(entry => !entry.name.trim());

  const off = !title.trim()
    ? text.needsTitle
    : (mode === 'new' ? changed.length === 0 : live ? schemas.length === 0 : !touched)
      ? text.needsChange[mode]
      : undefined;
  const save = () => {
    setAsked(true);
    if (off || nameTaken) {
      return;
    }
    if (unnamed) {
      setPicked(unnamed.id);
      return;
    }
    if (live && state !== 'couldn’t save') {
      let proposalId = editing?.proposalId;
      if (mode === 'new') {
        const had = new Set((listed?.schemaProposals?.edges ?? []).map(edge => edge.node.id));
        const refused = send(CreateSchemaProposalDocument, {
          input: {
            target: reference,
            title: title.trim(),
            description: description.trim(),
            isDraft: true,
            author: me,
          },
        });
        if (refused) {
          toasts.add({ tone: 'danger', title: refused });
          return;
        }
        proposalId = (
          nectar.query(SchemaProposalsDocument, listVariables).data?.schemaProposals?.edges ?? []
        ).find(edge => !had.has(edge.node.id))?.node.id;
      }
      for (const schema of proposalId ? schemas : []) {
        const answer = nectar.mutate(ProposeSchemaDocument, {
          input: {
            target: reference,
            schemaProposalId: proposalId,
            meta: { author: me, commit: '' },
            ...schema,
          },
        });
        const check = answer.data?.schemaCheck;
        // A check that ran and failed is the proposal's to show. One that never ran is refused.
        const refused =
          answer.errors?.[0]?.message ??
          (check?.__typename === 'SchemaCheckError' && !check.schemaCheck
            ? (check.errors.edges[0]?.node.message ?? text.failedSave)
            : undefined);
        if (refused) {
          toasts.add({ tone: 'danger', title: refused });
          if (mode === 'new') {
            onSaved?.(proposalId);
          }
          return;
        }
      }
      toasts.add({ tone: 'success', title: text.done[mode] });
      onSaved?.(proposalId);
      return;
    }
    setBusy(true);
    // Figma's frame has nothing to send to: the save ends after a moment.
    window.setTimeout(() => {
      setBusy(false);
      if (state === 'couldn’t save') {
        toasts.add({ tone: 'danger', title: text.failedSave });
        return;
      }
      toasts.add({ tone: 'success', title: text.done[mode] });
      onSaved?.();
    }, 700);
  };

  const back = { children: text.back[mode], href: '#', ...backLink };
  const shell = {
    ...at.shell,
    scope: 'target',
    startOn: { section: 'Schema', page: 'Proposals' },
  } as const;
  const head = (
    <PageHead
      titleKind="name"
      back={back}
      overline={mode === 'new' ? text.overline.new : text.overline.edit(scene.stage)}
      title={mode === 'new' ? text.title.new : text.title.edit(scene.title)}
      lede={text.lede[mode](project)}
    />
  );

  if (state === 'no access' || failed) {
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide
            toolbar={toolbar}
            head={
              <>
                {head}
                {failed ? (
                  // Figma draws no failed load here: the proposal page's own is used.
                  <Banner
                    tone="danger"
                    action={{ label: proposal.retry, onClick: () => setRetried(true) }}
                  >
                    {proposal.failed}
                  </Banner>
                ) : null}
              </>
            }
          >
            {failed ? null : <NoAccessBlock labels={text.noAccess} />}
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  return (
    <FixtureShell
      {...shell}
      action={{
        label: text.submit[mode],
        disabled: busy || loading || off !== undefined,
        disabledReason: busy || loading ? undefined : off,
        onClick: save,
      }}
      secondaryAction={{ label: text.discard, disabled: busy, onClick: onDiscard }}
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={head}
          bar={
            <ControlsRow
              trailing={
                <SegmentedControl
                  size="sm"
                  aria-label={text.views.label}
                  value={view}
                  onValueChange={next => setView(next as SchemaEditorView)}
                  options={[
                    { value: 'edit', label: text.views.edit },
                    { value: 'changes', label: text.views.changes },
                  ]}
                />
              }
            />
          }
          aside={
            <>
              <ProposalDetails
                title={title}
                onTitleChange={next => {
                  setTouched(true);
                  setTitle(next);
                }}
                description={description}
                onDescriptionChange={next => {
                  setTouched(true);
                  setDescription(next);
                }}
                titleError={asked && !title.trim() ? text.needsTitle : undefined}
                readOnly={busy || loading}
                labels={text.details}
              />
              {monolith ? null : (
                <SubgraphPicker
                  count={loading ? undefined : names.length + added.length}
                  subgraphs={loading ? [] : matches(changed)}
                  unchanged={
                    loading
                      ? undefined
                      : {
                          label: text.notChanged(unchanged.length),
                          subgraphs: matches(unchanged),
                          open: unchangedOpen || query.trim() !== '' || !pickedChanged,
                          onOpenChange: setUnchangedOpen,
                        }
                  }
                  value={picked}
                  onValueChange={setPicked}
                  search={{ value: query, onValueChange: setQuery }}
                  add={
                    loading || busy
                      ? undefined
                      : {
                          label: newName,
                          onClick: () => {
                            const id = `new-${added.length}`;
                            setTouched(true);
                            setAdded(now => [...now, { id, name: '', url: '' }]);
                            setPicked(id);
                            setView('edit');
                          },
                        }
                  }
                  labels={{
                    ...proposal.picker(project),
                    empty: loading ? null : proposal.picker(project).empty,
                  }}
                >
                  {pickedNew ? (
                    <NewSubgraphFields
                      name={pickedNew.name}
                      onNameChange={next => setField('name', next)}
                      url={pickedNew.url}
                      onUrlChange={next => setField('url', next)}
                      nameError={
                        nameTaken
                          ? text.nameTaken(project)
                          : asked && !pickedNew.name.trim()
                            ? text.needsName(project)
                            : undefined
                      }
                      readOnly={busy}
                      labels={text.fields(project)}
                    />
                  ) : null}
                </SubgraphPicker>
              )}
            </>
          }
          asideWidth="wide"
        >
          <SchemaEditor
            key={picked}
            before={before}
            value={value}
            onValueChange={write}
            view={view}
            title={
              monolith
                ? text.editorTitle.schema
                : pickedNew
                  ? text.editorTitle.added(pickedNew.name || newName, project)
                  : text.editorTitle.subgraph(picked)
            }
            summary={version.diff.summary(lineChanges(before, value))}
            action={{
              label: text.prettify,
              onClick: () => {
                try {
                  write(print(parse(value)));
                } catch {
                  // A schema that doesn't parse is left as it was written.
                }
              },
            }}
            readOnly={busy}
            loading={loading}
            height={editorHeight}
            labels={text.editor}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

/** The page starts over on Discard unless the host leaves it. */
export function EditProposal({ onDiscard, ...props }: Props): ReactElement {
  const [round, setRound] = useState(0);
  return (
    <Editing key={round} {...props} onDiscard={onDiscard ?? (() => setRound(now => now + 1))} />
  );
}

export function TargetEditProposal(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <EditProposal {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / New proposal and Screen / Edit proposal, on Page / Wide: one editor for both,
 * on the schema nectar's target serves, with the proposal's details and its subgraph list beside
 * it. Edit and Changes switch between Apiary's editor and the diff of what has been written so
 * far. Create draft makes the proposal and sends each changed subgraph as a check of it, saving an
 * edit sends the subgraphs that changed since as new checks, and Discard starts the page over.
 */
export const EditProposalScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    mode: { type: 'radio', options: modes, default: 'new' },
    state: { type: 'select', options: states, default: 'default' },
    project: { type: 'radio', options: schemaProjects, default: 'federation' },
    view: { type: 'radio', options: views, default: 'edit' },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <TargetEditProposal key={Object.values(values).join('-')} {...values} />
    </Session>
  ),
});
