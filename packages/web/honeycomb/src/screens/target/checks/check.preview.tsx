import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { BlockMessage } from '../../../components/blocks/block-message/block-message';
import { Block } from '../../../components/blocks/block/block';
import { CheckApproval } from '../../../components/blocks/checks/check-approval';
import { FactsBlock } from '../../../components/blocks/facts-block/facts-block';
import { CheckedBefore } from '../../../components/blocks/history/checked-before';
import { FileChanges } from '../../../components/blocks/history/file-changes';
import { StatGroup } from '../../../components/blocks/stat-group/stat-group';
import { CompositionErrors } from '../../../components/data/composition-errors/composition-errors';
import { SchemaChanges } from '../../../components/data/schema-changes/schema-changes';
import { SchemaDiff, type SchemaDiffView } from '../../../components/data/schema-diff/schema-diff';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { StageChangeForm } from '../../../components/forms/stage-change-form/stage-change-form';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { CheckGraphMenu } from '../../../components/navigation/check-graph-menu/check-graph-menu';
import { checkGraphMenuLabels, toastLabels } from '../../../fixtures/labels';
import {
  check,
  checkMonolithScene,
  checkPolicyMessages,
  checkScenes,
  checkSdl,
  checkTabs,
  schemaChangesLabels,
  type CheckChangeGroup,
  type CheckFindings,
  type CheckScene,
  type CheckSceneName,
  type CheckTab,
} from '../../../fixtures/schema-checks';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Checks/Check';

const sceneNames = Object.keys(checkScenes) as CheckSceneName[];
const states = [...sceneNames, 'can’t approve', 'loading', 'couldn’t load', 'not found'] as const;
const projects = ['federation', 'monolith'] as const;
const tabs = ['changes', 'subgraph', 'api', 'supergraph', 'policy'] as const;
const graphs = ['default', 'public-api', 'partner', 'internal'] as const;
const approves = ['closed', 'open'] as const;

type Props = {
  state: (typeof states)[number];
  project: (typeof projects)[number];
  /** The tab that shows. With `onTabChange` the host holds it, as a router does in the address. */
  tab?: CheckTab;
  onTabChange?: (tab: CheckTab) => void;
  /** The graph every tab follows. With `onGraphChange` the host holds it. */
  graph?: string;
  onGraphChange?: (graph: string) => void;
  /** The Approve form, on a check with unapproved breaking changes. */
  approve?: (typeof approves)[number];
  /** Where the link above the head goes. */
  backLink?: FixtureLink;
  /** Where Check rules goes. */
  rulesLink?: FixtureLink;
  /** Where Open in Schema goes, by the changed coordinate. */
  schemaLink?: (coordinate: string) => FixtureLink;
  /** Where an affected app deployment goes, narrowed to the operations that use the coordinate. */
  deploymentLink?: (app: string, version: string, coordinate: string) => FixtureLink;
};

const text = check;
const diffHeight = 560;

type Approved = { comment: string };

// What the failed check reads once the viewer approves it.
const approvedScene = (scene: CheckScene, { comment }: Approved): CheckScene => ({
  ...scene,
  outcome: 'approved',
  head: { title: scene.approve?.approved ?? scene.head.title, lede: scene.head.lede },
  approve: undefined,
  approval: {
    comment: comment.trim() ? `“${comment.trim()}”` : undefined,
    by: text.approveForm.by(scene.context),
  },
  stats: scene.stats?.map(entry =>
    entry.label === 'Breaking changes'
      ? { ...entry, change: `${entry.value} approved`, caption: undefined }
      : entry,
  ),
  groups: scene.groups.map(group =>
    group.panel
      ? {
          ...group,
          panel: false,
          open: [],
          changes: group.changes.map(change => ({
            ...change,
            usage: text.approveForm.approvedBy,
            usageTone: undefined,
          })),
        }
      : group,
  ),
  facts: scene.facts.map(fact =>
    fact.label === 'Result' ? { ...fact, value: 'Approved', kind: 'status', tone: 'info' } : fact,
  ),
});

export function Check({
  state,
  project,
  tab: givenTab,
  onTabChange,
  graph: givenGraph,
  onGraphChange,
  approve = 'closed',
  backLink,
  rulesLink,
  schemaLink,
  deploymentLink,
}: Props): ReactElement {
  const toasts = useToast();
  const monolith = project === 'monolith';
  const named = sceneNames.includes(state as CheckSceneName)
    ? checkScenes[state as CheckSceneName]
    : checkScenes.failed;
  const [approved, setApproved] = useState<Approved>();
  const base: CheckScene = monolith ? checkMonolithScene : named;
  const shown = approved ? approvedScene(base, approved) : base;
  const [retried, setRetried] = useState(false);
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;

  const [ownGraph, setOwnGraph] = useState(givenGraph ?? 'default');
  const askedGraph = onGraphChange ? (givenGraph ?? 'default') : ownGraph;
  const graph =
    !monolith && shown.graphs.contracts.some(entry => entry.id === askedGraph)
      ? askedGraph
      : 'default';
  const setGraph = onGraphChange ?? setOwnGraph;
  const onContract = graph !== 'default';
  const findings: CheckFindings = (onContract && shown.contractFindings?.[graph]) || shown;

  const options = checkTabs(monolith, onContract);
  const [ownTab, setOwnTab] = useState<CheckTab>(givenTab ?? 'changes');
  const asked = onTabChange ? (givenTab ?? 'changes') : ownTab;
  const tab = options.some(option => option.value === asked) ? asked : 'changes';
  const setTab = onTabChange ?? setOwnTab;

  const [view, setView] = useState<SchemaDiffView>('diff');
  const [formOpen, setFormOpen] = useState(approve === 'open');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = () => {
    setBusy(true);
    // Nothing is sent: the check reads approved after a moment.
    window.setTimeout(() => {
      setBusy(false);
      setFormOpen(false);
      setApproved({ comment });
      toasts.add({ tone: 'success', title: shown.approve?.done });
    }, 700);
  };

  const links = (coordinate: string) => [
    // The usage page comes with Insights, so the link goes nowhere yet.
    { children: text.links.insights, href: '#' },
    { children: text.links.schema, href: '#', ...schemaLink?.(coordinate) },
  ];
  const withLinks = (group: CheckChangeGroup) =>
    group.changes.map(change =>
      change.details?.operations
        ? {
            ...change,
            details: {
              ...change.details,
              deployments: change.details.deployments?.map(entry => {
                const [app = '', version = ''] = String(entry.label).split(' ');
                return {
                  href: '#',
                  ...entry,
                  ...deploymentLink?.(app, version, change.coordinate),
                };
              }),
              links: links(change.coordinate),
            },
          }
        : change,
    );

  const name = monolith ? 'schema' : shown.subgraph;
  const sdl =
    tab === 'supergraph' ? checkSdl.supergraph : tab === 'api' ? checkSdl.api : checkSdl.subgraph;
  const file = tab === 'supergraph' ? 'supergraph' : tab === 'api' ? 'schema' : name;
  const messages = checkPolicyMessages(shown, (monolith ? checkSdl.api : checkSdl.subgraph).after);

  const body =
    tab === 'changes' ? (
      <>
        {loading || !shown.approval ? null : (
          <CheckApproval {...shown.approval} labels={{ title: text.approval }} />
        )}
        {loading || findings.stats ? (
          <Block variant="tray" label={text.found} loading={loading} skeleton="stat">
            {findings.stats ? <StatGroup items={findings.stats} /> : null}
          </Block>
        ) : null}
        {loading ? <Block label={text.changes} loading /> : null}
        {loading || !shown.errors ? null : (
          <Block variant="panel" label={text.errors} count={shown.errors.length}>
            <CompositionErrors label={text.errors} errors={shown.errors} />
          </Block>
        )}
        {loading || !shown.message ? null : (
          <Block label={text.changes}>
            <BlockMessage icon={false}>{shown.message}</BlockMessage>
          </Block>
        )}
        {loading
          ? null
          : findings.groups.map(group => (
              <Block
                key={group.label}
                variant={group.panel ? 'panel' : 'open'}
                label={group.label}
                count={group.count}
                meta={group.meta}
              >
                <SchemaChanges
                  label={group.label}
                  changes={withLinks(group)}
                  defaultOpen={group.open}
                  labels={schemaChangesLabels}
                />
              </Block>
            ))}
      </>
    ) : !shown.composed ? (
      // Figma draws no schema tabs for a check that didn't compose.
      <BlockMessage kind="unavailable">{text.notComposed}</BlockMessage>
    ) : tab === 'policy' ? (
      <SchemaDiff
        after={(monolith ? checkSdl.api : checkSdl.subgraph).after}
        view="full"
        onViewChange={setView}
        title={`${name}@${shown.id}`}
        summary={text.diff.policy(messages.length)}
        messages={messages}
        download={{ label: text.diff.download, onClick: () => {} }}
        height={diffHeight}
        labels={text.diff.labels}
      />
    ) : (
      <SchemaDiff
        before={shown.changed ? sdl.before : sdl.after}
        after={sdl.after}
        view={view}
        onViewChange={setView}
        title={
          !shown.changed || view === 'full'
            ? `${file}@${shown.id}`
            : `${file}@8f3a2c1 → ${file}@${shown.id}`
        }
        summary={view === 'full' && shown.changed ? undefined : text.diff.summary}
        download={{ label: text.diff.download, onClick: () => {} }}
        height={diffHeight}
        labels={text.diff.labels}
      />
    );

  const rulesBlock = shown.rule ? (
    <CheckedBefore
      label={text.rule.title}
      link={{ children: text.rule.link, href: '#', ...rulesLink }}
    >
      {shown.rule}
    </CheckedBefore>
  ) : null;

  const aside =
    tab === 'changes' ? (
      <>
        <FactsBlock
          state={loading ? 'loading' : 'default'}
          facts={shown.facts}
          labels={{ title: text.about }}
        />
        {loading || !shown.contracts ? null : (
          <FactsBlock
            facts={shown.contracts}
            count={shown.contracts.length}
            labels={{ title: text.contracts }}
          />
        )}
        {loading ? null : rulesBlock}
      </>
    ) : !shown.composed ? undefined : tab === 'policy' ? (
      shown.policy.length > 0 ? (
        <FileChanges
          changes={shown.policy.map(message => ({
            coordinate: message.coordinate,
            status: { tone: 'warning', label: text.warning },
          }))}
          labels={text.messages}
        />
      ) : undefined
    ) : findings.fileChanges.length > 0 ? (
      <FileChanges
        changes={findings.fileChanges}
        note={findings.fileChanges.some(change => change.usage) ? text.fileChangesNote : undefined}
        labels={text.fileChanges}
      />
    ) : undefined;

  const back = { children: text.back, href: '#', ...backLink };
  const startOn = { section: 'Checks', page: 'Checks' };

  if (state === 'not found') {
    return (
      <FixtureShell scope="target" startOn={startOn}>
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

  // A contract's graph has no Approve: a check is approved whole.
  const approvable = !loading && !failed && !onContract && shown.approve;

  return (
    <FixtureShell
      scope="target"
      startOn={startOn}
      action={
        !approvable
          ? undefined
          : state === 'can’t approve'
            ? {
                label: text.approve,
                disabled: true,
                disabledTitle: text.cantApprove.title,
                disabledReason: text.cantApprove.text,
                onClick: () => {},
              }
            : {
                label: text.approve,
                form: {
                  label: approvable.title,
                  open: formOpen,
                  onOpenChange: setFormOpen,
                  content: (
                    <StageChangeForm
                      comment={comment}
                      onCommentChange={setComment}
                      busy={busy}
                      onCancel={() => setFormOpen(false)}
                      onSubmit={submit}
                      labels={{
                        title: approvable.title,
                        description: approvable.description,
                        comment: text.approveForm.comment,
                        placeholder: text.approveForm.placeholder,
                        cancel: text.approveForm.cancel,
                        submit: text.approveForm.submit,
                      }}
                    />
                  ),
                },
              }
      }
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <>
              {failed ? (
                // Figma draws no failed load: the head is made from the check that didn't arrive.
                <PageHead titleKind="name" back={back} title={text.overline()} />
              ) : (
                <PageHead
                  titleKind="statement"
                  back={back}
                  overline={text.overline(loading ? undefined : shown.id)}
                  title={shown.head.title}
                  lede={shown.head.lede}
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
            </>
          }
          bar={
            failed ? undefined : (
              <ControlsRow
                leading={
                  monolith || loading ? undefined : (
                    <CheckGraphMenu
                      defaultGraph={shown.graphs.defaultGraph}
                      contracts={shown.graphs.contracts}
                      value={graph}
                      onValueChange={setGraph}
                      labels={checkGraphMenuLabels}
                    />
                  )
                }
                trailing={
                  <SegmentedControl
                    size="sm"
                    aria-label={text.tabs}
                    value={tab}
                    onValueChange={value => setTab(value as CheckTab)}
                    options={options}
                  />
                }
              />
            )
          }
          aside={failed ? undefined : aside}
        >
          {failed ? null : body}
        </PageWide>
      )}
    </FixtureShell>
  );
}

export function TargetCheck(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Check {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Check, on Page / Wide: what a check found, with what it is in the aside. The
 * tabs move to the subgraph, API schema, supergraph and policy views, the graph picker moves to a
 * contract's graph, and Approve takes an optional comment and turns the check into an approved one.
 */
export const CheckScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'failed' },
    project: { type: 'radio', options: projects, default: 'federation' },
    tab: { type: 'radio', options: tabs, default: 'changes' },
    graph: { type: 'select', options: graphs, default: 'default' },
    approve: { type: 'radio', options: approves, default: 'closed' },
  }),
  render: values => <TargetCheck key={Object.values(values).join('-')} {...values} />,
});
