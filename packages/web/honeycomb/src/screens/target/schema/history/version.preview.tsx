import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, SegmentedControl, useCopied } from '@graphql-hive/honeycomb-primitives';
import { BlockMessage } from '../../../../components/blocks/block-message/block-message';
import { Block } from '../../../../components/blocks/block/block';
import { FactsBlock } from '../../../../components/blocks/facts-block/facts-block';
import { CheckedBefore } from '../../../../components/blocks/history/checked-before';
import { FileChanges } from '../../../../components/blocks/history/file-changes';
import { SubgraphPicker } from '../../../../components/blocks/history/subgraph-picker';
import { VersionSubgraphs } from '../../../../components/blocks/history/version-subgraphs';
import { StatGroup } from '../../../../components/blocks/stat-group/stat-group';
import { CompositionErrors } from '../../../../components/data/composition-errors/composition-errors';
import { SchemaChanges } from '../../../../components/data/schema-changes/schema-changes';
import {
  SchemaDiff,
  type SchemaDiffView,
} from '../../../../components/data/schema-diff/schema-diff';
import { PromoteForm } from '../../../../components/forms/promote-form/promote-form';
import { ControlsRow } from '../../../../components/layouts/controls-row/controls-row';
import { PageHead } from '../../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../../components/layouts/page/page';
import { CheckGraphMenu } from '../../../../components/navigation/check-graph-menu/check-graph-menu';
import {
  promoteTargets,
  subgraphVersion,
  version,
  versionMonolithScene,
  versionScenes,
  versionSdl,
  versionSubgraphLists,
  versionTabs,
  type VersionScene,
  type VersionSceneName,
  type VersionTab,
} from '../../../../fixtures/history';
import { checkGraphMenuLabels } from '../../../../fixtures/labels';
import { nectar, Session, sessionControls, useAnswer } from '../../../../fixtures/nectar';
import {
  SchemaVersionDocument,
  SchemaVersionsDocument,
} from '../../../../fixtures/queries/schema-history';
import { toLiveVersion, versionIdFor } from '../../../../fixtures/queries/version-scene';
import { schemaProjects, type SchemaProject } from '../../../../fixtures/schema';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Schema/History/Version';

const sceneNames = Object.keys(versionScenes) as VersionSceneName[];
const states = [...sceneNames, 'loading', 'couldn’t load', 'not found'] as const;
const tabs = ['changes', 'subgraphs', 'api', 'supergraph'] as const;
const promotes = ['closed', 'open', 'different composition', 'roll back'] as const;

type Props = {
  state: (typeof states)[number];
  project: SchemaProject;
  /** The version to show, as a router has it in the address. Without it, the newest in `state`. */
  versionId?: string;
  /** The tab that shows. With `onTabChange` the host holds it, as a router does in the address. */
  tab?: VersionTab;
  onTabChange?: (tab: VersionTab) => void;
  /** The subgraph the Subgraphs tab shows. With `onSubgraphChange` the host holds it. */
  subgraph?: string;
  onSubgraphChange?: (subgraph: string) => void;
  /**
   * The Promote form. `different composition` is a target that composes with another version, and
   * `roll back` picks this target, on a version that isn't live.
   */
  promote?: (typeof promotes)[number];
  /** Where the link above the head goes. */
  backLink?: FixtureLink;
  /** Where Open check goes. */
  checkLink?: FixtureLink;
};

const text = version;
const diffHeight = 560;
const ours = '0.27.1';

export function Version({
  state,
  project: givenProject,
  versionId,
  tab: givenTab,
  onTabChange,
  subgraph: givenSubgraph,
  onSubgraphChange,
  promote = 'closed',
  backLink,
  checkLink,
}: Props): ReactElement {
  const place = useScreenPlace('target');
  const reference = {
    bySelector: {
      organizationSlug: place.organization,
      projectSlug: place.project,
      targetSlug: place.target,
    },
  };
  const listed = useAnswer(SchemaVersionsDocument, { target: reference, first: 50 })?.target;
  const placeProject: SchemaProject | undefined = !listed
    ? undefined
    : listed.project.type === 'SINGLE'
      ? 'monolith'
      : listed.project.type === 'STITCHING'
        ? 'stitching'
        : 'federation';
  const named = sceneNames.includes(state as VersionSceneName);
  // The project control asks for Figma's frame of another kind of project than the place's.
  const id =
    versionId ??
    (givenProject === placeProject ? versionIdFor(listed, named ? state : 'live') : undefined);
  const live = toLiveVersion(
    useAnswer(SchemaVersionDocument, { target: reference, id: id ?? '' })?.target,
    nectar.now,
  );
  const project = live && placeProject ? placeProject : givenProject;
  const monolith = project === 'monolith';
  // A scene nectar has no version for at this place stays Figma's frame.
  const scene: VersionScene | undefined = live
    ? live.scene
    : named
      ? monolith
        ? versionMonolithScene
        : versionScenes[state as VersionSceneName]
      : undefined;
  const missing = versionId !== undefined && !live;
  const [retried, setRetried] = useState(false);
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  // After Retry, and while loading, the page is the live version's.
  const shown: VersionScene = scene ?? (monolith ? versionMonolithScene : versionScenes.live);

  const options = versionTabs(project);
  const [ownTab, setOwnTab] = useState<VersionTab>(givenTab ?? 'changes');
  const asked = onTabChange ? (givenTab ?? 'changes') : ownTab;
  const tab = options.some(option => option.value === asked) ? asked : 'changes';
  const setTab = onTabChange ?? setOwnTab;

  const [graph, setGraph] = useState('default');
  const [view, setView] = useState<SchemaDiffView>('diff');
  const [query, setQuery] = useState('');
  const [unchangedOpen, setUnchangedOpen] = useState(false);

  const lists = live
    ? {
        changed: shown.subgraphs.map(row => ({
          id: row.name,
          name: row.name,
          tag: row.change.label,
        })),
        unchanged: live.unchanged.map(name => ({ id: name, name })),
      }
    : versionSubgraphLists(shown);
  const sdls = live?.sdl ?? versionSdl;
  // A version with nothing before it shows every subgraph in full, so none is set apart.
  const first = shown.compared === undefined;
  const changed = first ? [...lists.changed, ...lists.unchanged] : lists.changed;
  const unchanged = first ? [] : lists.unchanged;
  const [ownSubgraph, setOwnSubgraph] = useState(givenSubgraph);
  const picked =
    (onSubgraphChange ? givenSubgraph : ownSubgraph) ?? (changed[0] ?? unchanged[0])?.id ?? '';
  const pickedRow = shown.subgraphs.find(row => row.name === picked);
  const setSubgraph = (id: string) => {
    setView(shown.subgraphs.some(row => row.name === id) ? 'diff' : 'full');
    (onSubgraphChange ?? setOwnSubgraph)(id);
  };
  const matches = <T extends { name: string }>(entries: readonly T[]) =>
    entries.filter(entry => entry.name.toLowerCase().includes(query.trim().toLowerCase()));

  const [formOpen, setFormOpen] = useState(promote !== 'closed');
  const [copied, markCopied] = useCopied(1500);
  const targets = promoteTargets.map(target => ({
    ...target,
    composition:
      target.value === 'staging' && promote === 'different composition'
        ? '0.27.3'
        : target.composition,
  }));
  const [target, setTarget] = useState(
    promote === 'roll back' && !shown.live ? 'production' : 'staging',
  );
  const to = targets.find(entry => entry.value === target)!;
  const here = to.value === 'production';
  const differs = to.composition !== ours;
  const form = text.promoteForm;
  const lines = form.lines(shown.id, to.value);

  const diff = (
    name: string,
    sdl: { before: string; after: string },
    versions: { before?: string; after: string },
    same: boolean,
  ) => (
    <SchemaDiff
      before={same ? sdl.after : sdl.before}
      after={sdl.after}
      view={view}
      onViewChange={setView}
      title={
        same || !versions.before
          ? `${name}@${versions.after}`
          : `${name}@${versions.before} → ${name}@${versions.after}`
      }
      summary={first ? undefined : text.diff.summary}
      download={{ label: text.diff.download, onClick: () => {} }}
      height={diffHeight}
      labels={text.diff.labels}
    />
  );
  const schemaChanged = !first && shown.fileChanges.length > 0;
  const [before, after] = pickedRow?.version.split(' → ') ?? [];

  const body =
    tab === 'changes' ? (
      <>
        <Block label={text.whatChanged} loading={loading} skeleton="stat">
          {shown.message ? (
            <BlockMessage icon={false}>{shown.message}</BlockMessage>
          ) : shown.stats ? (
            <StatGroup items={shown.stats} />
          ) : null}
        </Block>
        {loading ? <Block label={text.changesLoading} loading /> : null}
        {loading || !shown.errors ? null : (
          <Block variant="panel" label={text.errors} count={shown.errors.length}>
            <CompositionErrors label={text.errors} errors={shown.errors} />
          </Block>
        )}
        {loading
          ? null
          : shown.groups.map(group => (
              <Block
                key={group.label}
                // Figma sets the changes that have usage in a panel. Their open row comes with Checks.
                variant={group.meta ? 'panel' : 'open'}
                label={group.label}
                count={group.count}
                meta={group.meta}
              >
                <SchemaChanges label={group.label} changes={group.changes} />
              </Block>
            ))}
        {loading || monolith || !shown.composed || shown.subgraphs.length === 0 ? null : (
          <VersionSubgraphs
            subgraphs={shown.subgraphs}
            note={shown.subgraphsNote}
            labels={text.subgraphs}
          />
        )}
      </>
    ) : tab === 'subgraphs' ? (
      diff(
        picked,
        live ? (live.subgraphSdl[picked] ?? { before: '', after: '' }) : versionSdl.subgraph,
        pickedRow
          ? { before: after ? before : undefined, after: after ?? before! }
          : { after: live ? (live.subgraphVersions[picked] ?? shown.id) : subgraphVersion(picked) },
        !pickedRow,
      )
    ) : !shown.composed ? (
      // Figma draws no schema tabs for a version that didn't compose.
      <BlockMessage kind="unavailable">{text.notComposed}</BlockMessage>
    ) : (
      diff(
        tab === 'supergraph' ? 'supergraph' : 'schema',
        tab === 'supergraph' ? sdls.supergraph : sdls.api,
        { before: shown.compared, after: shown.id },
        !schemaChanged,
      )
    );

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
        {loading || !shown.check ? null : (
          <CheckedBefore
            label={text.checked}
            link={{ children: shown.check.link, href: '#', ...checkLink }}
          >
            {shown.check.text}
          </CheckedBefore>
        )}
      </>
    ) : tab === 'subgraphs' ? (
      <SubgraphPicker
        count={changed.length + unchanged.length}
        subgraphs={matches(changed)}
        unchanged={
          unchanged.length > 0
            ? {
                label: text.picker.unchanged(unchanged.length),
                subgraphs: matches(unchanged),
                open:
                  unchangedOpen ||
                  query.trim() !== '' ||
                  unchanged.some(entry => entry.id === picked),
                onOpenChange: setUnchangedOpen,
              }
            : undefined
        }
        value={picked}
        onValueChange={setSubgraph}
        search={{ value: query, onValueChange: setQuery }}
        labels={text.picker}
      />
    ) : shown.composed && schemaChanged ? (
      <FileChanges changes={shown.fileChanges} labels={text.fileChanges} />
    ) : undefined;

  const back = { children: text.back, href: '#', ...backLink };

  if (state === 'not found' || missing) {
    return (
      <FixtureShell
        {...place.shell}
        scope="target"
        startOn={{ section: 'Schema', page: 'History' }}
      >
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
      {...place.shell}
      scope="target"
      startOn={{ section: 'Schema', page: 'History' }}
      action={
        // A contract's graph has no Promote: a version is promoted whole.
        loading || failed || graph !== 'default'
          ? undefined
          : shown.composed
            ? {
                label: text.promote,
                form: {
                  label: form.title(shown.id),
                  open: formOpen,
                  onOpenChange: setFormOpen,
                  content: (
                    <PromoteForm
                      targets={targets.map(entry => {
                        const live = shown.live && entry.value === 'production';
                        return {
                          value: entry.value,
                          label: entry.value,
                          description: live ? form.alreadyLive : form.serves(entry.serves),
                          disabled: live,
                        };
                      })}
                      target={target}
                      onTargetChange={setTarget}
                      targetHelp={
                        here ? form.rollsBack(to.serves) : form.help(to.serves, to.composition)
                      }
                      notice={differs ? form.notice(to.value, to.composition, ours) : undefined}
                      command={lines}
                      copy={{
                        label: copied ? form.copied : form.copy,
                        onClick: () => {
                          void navigator.clipboard?.writeText(lines.join('\n'));
                          markCopied(true);
                        },
                      }}
                      note={`${differs || monolith ? '' : form.contracts(to.value)}${form.token(to.value)}`}
                      labels={{
                        title: form.title(shown.id),
                        description: form.description(here),
                        target: form.target,
                        command: form.command,
                      }}
                    />
                  ),
                },
              }
            : {
                label: text.promote,
                disabled: true,
                disabledTitle: text.cantPromote.title,
                disabledReason: text.cantPromote.text,
                onClick: () => {},
              }
      }
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <>
              {failed ? (
                // Figma draws no failed load: the head is made from the version that didn't arrive.
                <PageHead titleKind="name" back={back} title={text.overline()} />
              ) : (
                <PageHead
                  titleKind="statement"
                  back={back}
                  overline={text.overline(shown.id)}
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
              {!failed && !loading && shown.banner ? (
                <Banner
                  tone="warning"
                  lead={shown.banner.lead}
                  action={{ label: shown.banner.action, onClick: () => setGraph('public-api') }}
                >
                  {shown.banner.text}
                </Banner>
              ) : null}
            </>
          }
          bar={
            failed ? undefined : (
              <ControlsRow
                leading={
                  project === 'federation' ? (
                    <CheckGraphMenu
                      defaultGraph={shown.graphs.defaultGraph}
                      contracts={shown.graphs.contracts}
                      value={graph}
                      onValueChange={setGraph}
                      labels={checkGraphMenuLabels}
                    />
                  ) : undefined
                }
                trailing={
                  <SegmentedControl
                    size="sm"
                    aria-label={text.tabs}
                    value={tab}
                    onValueChange={value => setTab(value as VersionTab)}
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

/**
 * Figma's Screen / Version, on Page / Wide, with a version of nectar's for the target the shell is
 * in: the newest one the `state` control names, or Figma's frame where there is none. What it
 * changed is in the body, with what it is in the aside. The tabs move to the subgraph, API schema and supergraph diffs, the graph picker moves to a
 * contract's graph, and Promote opens the command for another target.
 */
export const HistoryVersionScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'live' },
    project: { type: 'radio', options: schemaProjects, default: 'federation' },
    tab: { type: 'radio', options: tabs, default: 'changes' },
    promote: { type: 'select', options: promotes, default: 'closed' },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <Version key={Object.values(values).join('-')} {...values} />
    </Session>
  ),
});
