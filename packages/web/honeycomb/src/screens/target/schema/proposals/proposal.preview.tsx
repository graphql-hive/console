import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  Banner,
  SegmentedControl,
  ToastProvider,
  useToast,
  type MenuItems,
} from '@graphql-hive/honeycomb-primitives';
import { BlockMessage } from '../../../../components/blocks/block-message/block-message';
import { Block } from '../../../../components/blocks/block/block';
import { FactsBlock } from '../../../../components/blocks/facts-block/facts-block';
import { CheckedBefore } from '../../../../components/blocks/history/checked-before';
import { FileChanges } from '../../../../components/blocks/history/file-changes';
import { SubgraphPicker } from '../../../../components/blocks/history/subgraph-picker';
import { VersionSubgraphs } from '../../../../components/blocks/history/version-subgraphs';
import { ProposalChecks } from '../../../../components/blocks/proposals/proposal-checks';
import {
  ProposalComments,
  type ProposalThread,
} from '../../../../components/blocks/proposals/proposal-comments';
import { StatGroup } from '../../../../components/blocks/stat-group/stat-group';
import { CompositionErrors } from '../../../../components/data/composition-errors/composition-errors';
import { SchemaChanges } from '../../../../components/data/schema-changes/schema-changes';
import {
  SchemaDiff,
  type SchemaDiffView,
} from '../../../../components/data/schema-diff/schema-diff';
import { StageChangeForm } from '../../../../components/forms/stage-change-form/stage-change-form';
import { ControlsRow } from '../../../../components/layouts/controls-row/controls-row';
import { PageHead } from '../../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../../components/layouts/page/page';
import { version, versionSubgraphLists } from '../../../../fixtures/history';
import { toastLabels } from '../../../../fixtures/labels';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../../fixtures/nectar';
import {
  proposal,
  proposalChecks,
  proposalContracts,
  proposalFacts,
  proposalFileChanges,
  proposalScenes,
  proposalSdl,
  proposalStats,
  proposalTabs,
  proposalThreads,
  stageSteps,
  type ProposalScene,
  type ProposalSceneName,
  type ProposalStage,
  type ProposalTab,
  type StageStep,
} from '../../../../fixtures/proposals';
import {
  apiStage,
  proposalIdFor,
  toLiveProposal,
  type LiveThread,
} from '../../../../fixtures/queries/proposal-scene';
import {
  ReplyToSchemaProposalReviewDocument,
  ReviewSchemaProposalDocument,
  SchemaProposalDocument,
  SchemaProposalsDocument,
} from '../../../../fixtures/queries/proposals';
import { schemaProjects, type SchemaProject } from '../../../../fixtures/schema';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Schema/Proposals/Proposal';

const sceneNames = Object.keys(proposalScenes) as ProposalSceneName[];
const states = [...sceneNames, 'view only', 'loading', 'couldn’t load', 'not found'] as const;
const tabs = ['changes', 'schema', 'supergraph', 'checks'] as const;
const commentStates = ['threads', 'none', 'new comment'] as const;
const forms = ['closed', 'approve', 'cancel'] as const;

type Props = {
  state: (typeof states)[number];
  project: SchemaProject;
  /** The proposal to show, as a router has it in the address. Without it, the first in `state`. */
  proposalId?: string;
  /** The tab that shows. With `onTabChange` the host holds it, as a router does in the address. */
  tab?: ProposalTab;
  onTabChange?: (tab: ProposalTab) => void;
  /** The subgraph the Schema tab shows. With `onSubgraphChange` the host holds it. */
  subgraph?: string;
  onSubgraphChange?: (subgraph: string) => void;
  /** What the Schema tab's Comments start with. */
  comments?: (typeof commentStates)[number];
  /** The stage change form, on a proposal that is ready for review. */
  form?: (typeof forms)[number];
  /** Where the link above the head goes. */
  backLink?: FixtureLink;
  /** Where a row of the Checks tab goes, by the check's id. */
  checkLink?: (id: string) => FixtureLink;
  /** Edit: the app opens the editor. */
  onEdit?: () => void;
};

const text = proposal;
const words = text.comments;
const diffHeight = 560;

export function Proposal({
  state,
  project,
  proposalId,
  tab: givenTab,
  onTabChange,
  subgraph: givenSubgraph,
  onSubgraphChange,
  comments = 'threads',
  form = 'closed',
  backLink,
  checkLink,
  onEdit,
}: Props): ReactElement {
  const toasts = useToast();
  const monolith = project === 'monolith';
  const viewOnly = state === 'view only';
  const at = useScreenPlace('target');
  const listed = useAnswer(SchemaProposalsDocument, {
    input: {
      target: {
        bySelector: {
          organizationSlug: at.organization,
          projectSlug: at.project,
          targetSlug: at.target,
        },
      },
    },
    first: 200,
  });
  const named = sceneNames.includes(state as ProposalSceneName);
  // A stage change keeps the proposal on the page, though it is no longer the first at its stage.
  const [held, setHeld] = useState<{ for: string; id: string }>();
  const where = `${at.organization}/${at.project}/${at.target}`;
  const id =
    proposalId ??
    (held?.for === where ? held.id : undefined) ??
    proposalIdFor(listed, named ? state : 'ready for review');
  const live = toLiveProposal(
    useAnswer(SchemaProposalDocument, { id: id ?? '' })?.schemaProposal,
    nectar.now,
  );
  // A scene nectar has no proposal for at this place stays Figma's frame.
  const scene: ProposalScene =
    live?.scene ??
    (named ? proposalScenes[state as ProposalSceneName] : proposalScenes['ready for review']);
  const missing = proposalId !== undefined && !live;
  const [retried, setRetried] = useState(false);
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;

  const [ownStage, setOwnStage] = useState<ProposalStage>(scene.stage);
  const stage = live ? live.scene.stage : ownStage;
  const steps = stageSteps[stage];
  const canModify = !viewOnly && !loading && !failed;
  const editable = stage === 'draft' || stage === 'review' || stage === 'awaiting';

  const options = proposalTabs(project);
  const [ownTab, setOwnTab] = useState<ProposalTab>(givenTab ?? (viewOnly ? 'schema' : 'changes'));
  const asked = onTabChange ? (givenTab ?? 'changes') : ownTab;
  const tab = options.some(option => option.value === asked) ? asked : 'changes';
  const setTab = onTabChange ?? setOwnTab;

  const [view, setView] = useState<SchemaDiffView>('diff');
  const [query, setQuery] = useState('');
  const [unchangedOpen, setUnchangedOpen] = useState(false);
  const lists = live
    ? {
        changed: scene.subgraphs.map(row => ({
          id: row.name,
          name: row.name,
          tag: row.change.label,
        })),
        unchanged: Object.keys(live.unchanged).map(name => ({ id: name, name })),
      }
    : versionSubgraphLists(scene);
  const [ownSubgraph, setOwnSubgraph] = useState(givenSubgraph);
  const picked =
    (onSubgraphChange ? givenSubgraph : ownSubgraph) ?? lists.changed[0]?.id ?? 'users';
  const pickedChanged = lists.changed.some(entry => entry.id === picked);
  const setSubgraph = (id: string) => {
    setView(lists.changed.some(entry => entry.id === id) ? 'diff' : 'full');
    (onSubgraphChange ?? setOwnSubgraph)(id);
  };
  const matches = <T extends { name: string }>(entries: readonly T[]) =>
    entries.filter(entry => entry.name.toLowerCase().includes(query.trim().toLowerCase()));

  // The API has no resolved threads: resolving one of nectar's is kept on the page.
  const [resolvedHere, setResolvedHere] = useState<string[]>([]);
  const [ownThreads, setOwnThreads] = useState<LiveThread[]>(
    comments === 'none'
      ? []
      : comments === 'new comment'
        ? proposalThreads[scene.thread].filter(thread => thread.resolved)
        : proposalThreads[scene.thread],
  );
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [shownResolved, setShownResolved] = useState<string[]>([]);
  const [starting, setStarting] = useState<{ coordinate: string; value: string } | undefined>(
    comments === 'new comment' ? { coordinate: 'User.pronouns', value: '' } : undefined,
  );
  const threads: LiveThread[] = live
    ? live.threads.map(thread => ({ ...thread, resolved: resolvedHere.includes(thread.id) }))
    : ownThreads;
  const place = monolith ? undefined : words.place(picked);
  const refusedToast = (refused: string | undefined) => {
    if (refused) {
      toasts.add({ tone: 'danger', title: refused });
    }
  };
  const mine = (id: string, body: string) => ({ id, author: words.you, time: words.now, body });

  const shownThreads: ProposalThread[] = [
    ...(starting && canModify
      ? [
          {
            id: 'starting',
            coordinate: starting.coordinate,
            place,
            comments: [],
            composer: {
              value: starting.value,
              onValueChange: (value: string) => setStarting({ ...starting, value }),
              label: words.start,
              submit: {
                label: words.submit,
                onClick: () => {
                  if (live) {
                    refusedToast(
                      send(ReviewSchemaProposalDocument, {
                        input: {
                          schemaProposalId: live.proposalId,
                          commentBody: starting.value.trim(),
                          coordinate: starting.coordinate,
                          serviceName: monolith ? '' : picked,
                        },
                      }),
                    );
                  } else {
                    setOwnThreads(now => [
                      {
                        id: `thread-${now.length}`,
                        coordinate: starting.coordinate,
                        comments: [mine('first', starting.value.trim())],
                      },
                      ...now,
                    ]);
                  }
                  setStarting(undefined);
                },
              },
              cancel: { label: words.cancel, onClick: () => setStarting(undefined) },
            },
          },
        ]
      : []),
    ...threads.map(thread => {
      const folded = thread.resolved && !shownResolved.includes(thread.id);
      const draft = drafts[thread.id] ?? '';
      return {
        id: thread.id,
        coordinate: thread.coordinate,
        place: live ? (thread.subgraph ? words.place(thread.subgraph) : undefined) : place,
        comments: thread.comments,
        outdated: thread.outdated,
        resolved: folded
          ? {
              summary: words.resolved(thread.comments.length),
              show: {
                label: words.show,
                onClick: () => setShownResolved(now => [...now, thread.id]),
              },
            }
          : undefined,
        composer:
          canModify && !thread.resolved
            ? {
                value: draft,
                onValueChange: (value: string) =>
                  setDrafts(now => ({ ...now, [thread.id]: value })),
                label: words.reply,
                submit: {
                  label: words.reply,
                  onClick: () => {
                    if (live) {
                      refusedToast(
                        send(ReplyToSchemaProposalReviewDocument, {
                          input: { schemaProposalReviewId: thread.id, body: draft.trim() },
                        }),
                      );
                    } else {
                      setOwnThreads(now =>
                        now.map(other =>
                          other.id === thread.id
                            ? {
                                ...other,
                                comments: [
                                  ...other.comments,
                                  mine(`reply-${other.comments.length}`, draft.trim()),
                                ],
                              }
                            : other,
                        ),
                      );
                    }
                    setDrafts(now => ({ ...now, [thread.id]: '' }));
                  },
                },
                resolve: {
                  label: words.resolve,
                  onClick: () =>
                    live
                      ? setResolvedHere(now => [...now, thread.id])
                      : setOwnThreads(now =>
                          now.map(other =>
                            other.id === thread.id
                              ? { ...other, resolved: true, outdated: undefined }
                              : other,
                          ),
                        ),
                },
              }
            : undefined,
      };
    }),
  ];
  const commentsNote = viewOnly
    ? words.viewOnly
    : threads.length === 0 && !starting
      ? words.none
      : threads.some(thread => thread.outdated && !thread.resolved)
        ? words.outdated
        : undefined;

  const [step, setStep] = useState<StageStep | undefined>(
    scene.stage !== 'review' || form === 'closed'
      ? undefined
      : form === 'approve'
        ? stageSteps.review.forward
        : stageSteps.review.others.find(other => other.id === 'cancel'),
  );
  const [formOpen, setFormOpen] = useState(step !== undefined);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const open = (next: StageStep) => {
    setStep(next);
    setComment('');
    setFormOpen(true);
  };
  const move = () => {
    if (!step) {
      return;
    }
    if (live) {
      setHeld({ for: where, id: live.proposalId });
      const refused = send(ReviewSchemaProposalDocument, {
        input: {
          schemaProposalId: live.proposalId,
          commentBody: comment.trim(),
          serviceName: '',
          stageTransition: apiStage[step.to],
        },
      });
      setFormOpen(false);
      toasts.add(
        refused
          ? { tone: 'danger', title: refused }
          : { tone: 'success', title: text.moved(step.to) },
      );
      return;
    }
    setBusy(true);
    // A drawn scene sends nothing: the stage changes after a moment.
    window.setTimeout(() => {
      setBusy(false);
      setFormOpen(false);
      setOwnStage(step.to);
      toasts.add({ tone: 'success', title: text.moved(step.to) });
    }, 700);
  };
  const stepItems: MenuItems = steps.others.flatMap((other, index) => [
    ...(other.danger && index > 0 ? [{ type: 'divider' as const }] : []),
    {
      label: other.label,
      subtitle: other.hint,
      tone: other.danger ? ('danger' as const) : undefined,
      onSelect: () => open(other),
    },
  ]);
  const edit = { label: text.edit, onClick: () => onEdit?.() };

  const diff = (title: string, sdl: { before: string; after: string }, same: boolean) => (
    <SchemaDiff
      before={same ? sdl.after : sdl.before}
      after={sdl.after}
      view={view}
      onViewChange={setView}
      title={title}
      summary={version.diff.summary}
      download={{ label: version.diff.download, onClick: () => {} }}
      onSelect={
        canModify && tab === 'schema'
          ? coordinate => (coordinate ? setStarting({ coordinate, value: '' }) : undefined)
          : undefined
      }
      height={diffHeight}
      labels={version.diff.labels}
    />
  );

  const body =
    tab === 'changes' ? (
      <>
        {loading ? null : (
          <CheckedBefore variant="open" label={text.description}>
            {scene.description}
          </CheckedBefore>
        )}
        {loading || !scene.errors ? null : (
          <Block variant="panel" label={text.errors} count={scene.errors.length}>
            <CompositionErrors label={text.errors} errors={scene.errors} />
          </Block>
        )}
        <Block label={text.whatItChanges} loading={loading} skeleton="stat">
          <StatGroup items={live?.stats ?? proposalStats(scene, project)} />
        </Block>
        {loading ? <Block label={text.changesLoading} loading /> : null}
        {loading
          ? null
          : scene.groups.map(group => (
              <Block key={group.label} label={group.label} count={group.count}>
                <SchemaChanges label={group.label} changes={group.changes} />
              </Block>
            ))}
        {loading || monolith ? null : (
          <VersionSubgraphs
            subgraphs={scene.subgraphs}
            note={scene.subgraphsNote}
            labels={text.subgraphs(project)}
          />
        )}
      </>
    ) : tab === 'schema' ? (
      monolith ? (
        diff(text.diffTitle.schema(scene.compared), live?.sdl.schema ?? proposalSdl.schema, false)
      ) : (
        diff(
          text.diffTitle.subgraph(picked, pickedChanged),
          live
            ? (live.sdl[picked] ?? {
                before: live.unchanged[picked] ?? '',
                after: live.unchanged[picked] ?? '',
              })
            : proposalSdl.subgraph,
          !pickedChanged,
        )
      )
    ) : tab === 'supergraph' ? (
      scene.composes ? (
        diff(
          text.diffTitle.supergraph(scene.compared),
          live?.supergraph ?? proposalSdl.schema,
          false,
        )
      ) : (
        // Figma draws no Supergraph tab for a proposal that doesn't compose.
        <BlockMessage kind="unavailable">{text.notComposed}</BlockMessage>
      )
    ) : (
      <ProposalChecks
        state={loading ? 'loading' : 'default'}
        checks={(live?.checks ?? proposalChecks(scene)).map(check => ({
          ...check,
          href: '#',
          ...checkLink?.(check.id),
        }))}
        note={text.checksNote(project)}
        labels={text.checksTab(project)}
      />
    );

  const about = (
    <>
      <FactsBlock
        state={loading ? 'loading' : 'default'}
        facts={
          live
            ? // Nectar has no composition version for a proposal, and one with no check compares with nothing.
              proposalFacts(scene, stage).filter(
                fact =>
                  fact.label !== 'Composed with' &&
                  (fact.label !== 'Compared with' || scene.compared !== ''),
              )
            : proposalFacts(scene, stage)
        }
        labels={{ title: text.about }}
      />
      {loading || monolith || live ? null : (
        <FactsBlock facts={proposalContracts(scene)} count={3} labels={{ title: text.contracts }} />
      )}
      {loading ? null : (
        <CheckedBefore
          label={text.checks.title}
          link={{
            children: text.checks.link,
            href: '#',
            onClick: event => {
              event.preventDefault();
              setTab('checks');
            },
          }}
        >
          {scene.checks}
        </CheckedBefore>
      )}
    </>
  );
  const aside =
    tab === 'schema' ? (
      <>
        {monolith ? null : (
          <SubgraphPicker
            count={lists.changed.length + lists.unchanged.length}
            subgraphs={matches(lists.changed)}
            unchanged={{
              label: text.unchanged(lists.unchanged.length),
              subgraphs: matches(lists.unchanged),
              open: unchangedOpen || query.trim() !== '' || !pickedChanged,
              onOpenChange: setUnchangedOpen,
            }}
            value={picked}
            onValueChange={setSubgraph}
            search={{ value: query, onValueChange: setQuery }}
            labels={text.picker(project)}
          />
        )}
        <ProposalComments
          threads={shownThreads}
          count={shownThreads.length > 0 ? shownThreads.length : undefined}
          note={commentsNote}
          labels={{ title: words.title }}
        />
      </>
    ) : tab === 'supergraph' ? (
      scene.composes ? (
        <FileChanges changes={live?.fileChanges ?? proposalFileChanges} labels={text.fileChanges} />
      ) : undefined
    ) : (
      about
    );

  const back = { children: text.back, href: '#', ...backLink };
  const shell = {
    ...at.shell,
    scope: 'target',
    startOn: { section: 'Schema', page: 'Proposals' },
  } as const;

  if (state === 'not found' || missing) {
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide
            toolbar={toolbar}
            head={
              <PageHead
                titleKind="statement"
                back={back}
                overline={text.overline()}
                title={text.notFound.title}
                lede={text.notFound.lede}
              />
            }
          >
            {null}
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  return (
    <FixtureShell
      {...shell}
      action={
        canModify && steps.forward
          ? {
              label: steps.forward.label,
              onClick: () => open(steps.forward!),
              split:
                stepItems.length > 0 ? { label: text.otherSteps, items: stepItems } : undefined,
            }
          : undefined
      }
      menuAction={
        canModify && !steps.forward && stepItems.length > 0
          ? { label: text.changeStage, items: stepItems }
          : undefined
      }
      secondaryAction={canModify && editable ? edit : undefined}
      form={
        step
          ? {
              label: step.title,
              open: formOpen,
              onOpenChange: setFormOpen,
              content: (
                <StageChangeForm
                  comment={comment}
                  onCommentChange={setComment}
                  tone={step.danger ? 'danger' : 'default'}
                  busy={busy}
                  onCancel={() => setFormOpen(false)}
                  onSubmit={move}
                  labels={{
                    title: step.title,
                    description: step.description,
                    comment: text.comment,
                    cancel: step.cancel ?? text.cancel,
                    submit: step.label,
                  }}
                />
              ),
            }
          : undefined
      }
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <>
              {failed ? (
                // Figma draws no failed load: the head is made from the proposal that didn't arrive.
                <PageHead titleKind="name" back={back} title={text.overline()} />
              ) : (
                <PageHead
                  titleKind="name"
                  back={back}
                  overline={text.overline(loading ? undefined : stage)}
                  title={scene.title}
                  lede={scene.lede}
                  loading={loading}
                />
              )}
              {failed ? (
                <Banner
                  tone="danger"
                  action={{ label: text.retry, onClick: () => setRetried(true) }}
                >
                  {text.failed}
                </Banner>
              ) : null}
              {viewOnly ? <Banner tone="info">{text.viewOnly}</Banner> : null}
            </>
          }
          bar={
            failed ? undefined : (
              <ControlsRow
                trailing={
                  <SegmentedControl
                    size="sm"
                    aria-label={text.tabs}
                    value={tab}
                    onValueChange={value => setTab(value as ProposalTab)}
                    options={options}
                  />
                }
              />
            )
          }
          aside={failed ? undefined : aside}
          asideWidth={tab === 'schema' ? 'wide' : 'default'}
        >
          {failed ? null : body}
        </PageWide>
      )}
    </FixtureShell>
  );
}

export function TargetProposal(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Proposal {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Proposal, on Page / Wide, with a proposal of nectar's for the target the shell
 * is in: the first one at the stage the `state` control names, or Figma's frame where there is
 * none. It shows what the proposal changes, its schema diff with the comments beside it, the
 * supergraph and its checks. The stage steps open the form under the toolbar and send the change;
 * selecting a line in the Schema tab's diff starts a comment, Reply sends one, and Resolve thread
 * works on the page's own state.
 */
export const ProposalScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'ready for review' },
    project: { type: 'radio', options: schemaProjects, default: 'federation' },
    tab: { type: 'radio', options: tabs, default: 'changes' },
    comments: { type: 'radio', options: commentStates, default: 'threads' },
    form: { type: 'radio', options: forms, default: 'closed' },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <TargetProposal key={Object.values(values).join('-')} {...values} />
    </Session>
  ),
});
