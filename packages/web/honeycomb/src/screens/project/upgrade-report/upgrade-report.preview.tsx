import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { FactsBlock } from '../../../components/blocks/facts-block/facts-block';
import { CompositionNews } from '../../../components/blocks/upgrade-report/composition-news';
import {
  UpgradeReport,
  type UpgradeReportSection,
} from '../../../components/blocks/upgrade-report/upgrade-report';
import { UpgradeReportControls } from '../../../components/blocks/upgrade-report/upgrade-report-controls';
import type { SchemaDiffView } from '../../../components/data/schema-diff/schema-diff';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { RunUpgradeReportDocument } from '../../../fixtures/queries/composition';
import { dayLabel, longDateOf, timeOf } from '../../../fixtures/queries/format';
import { toReportTargets, UpgradeReportDocument } from '../../../fixtures/queries/upgrade-report';
import {
  supergraphAfter,
  supergraphBefore,
  upgradeReport,
  upgradeReportErrors,
  upgradeReportErrorsShown,
  upgradeReportFacts,
  upgradeReportFor,
  upgradeReportHeads,
  upgradeReportTargets,
} from '../../../fixtures/upgrade-report';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Project/UpgradeReport';

const text = upgradeReport;
const docs = 'https://the-guild.dev/graphql/hive/docs';

type Body = keyof typeof upgradeReportFacts;

type Scene = {
  target: string;
  head: keyof typeof upgradeReportHeads;
  body: Body;
  targets?: keyof typeof upgradeReportTargets;
  errors?: keyof typeof upgradeReportErrors;
  outOfDate?: boolean;
};

const scenes = {
  // The reports nectar has for the project the shell is in. Without one, a report that couldn't run.
  'from nectar': { target: 'production', head: 'couldn’t run', body: 'couldn’t run' },
  fails: { target: 'production', head: 'fails', body: 'fails' },
  'output changes': { target: 'staging', head: 'output changes', body: 'output changes' },
  ready: { target: 'development', head: 'ready', body: 'ready' },
  'supergraph changed': {
    target: 'staging',
    head: 'supergraph changed',
    body: 'supergraph changed',
  },
  'a contract fails': { target: 'production', head: 'contract fails', body: 'contract fails' },
  'many errors': { target: 'production', head: 'many errors', body: 'fails', errors: 'many' },
  'many targets': { target: 'production', head: 'fails', body: 'fails', targets: 'many' },
  'out of date': { target: 'production', head: 'fails', body: 'fails', outOfDate: true },
  'native report': { target: 'production', head: 'native', body: 'native' },
  'nothing to compose': {
    target: 'preview',
    head: 'nothing to compose',
    body: 'nothing to compose',
    targets: 'preview',
  },
  running: { target: 'production', head: 'running', body: 'running' },
  'couldn’t run': { target: 'production', head: 'couldn’t run', body: 'couldn’t run' },
} satisfies Record<string, Scene>;

type SceneName = keyof typeof scenes;

/** What another target's tab shows. */
const sceneOf: Record<string, SceneName> = {
  production: 'fails',
  staging: 'output changes',
  development: 'ready',
  preview: 'nothing to compose',
};

type Props = {
  state: SceneName;
  /** Where the link above the head goes. */
  backLink?: FixtureLink;
};

export function Report({ state, backLink }: Props): ReactElement {
  const toasts = useToast();
  const { organization, project: projectSlug, shell } = useScreenPlace('project');
  const asked = useAnswer(UpgradeReportDocument, { organizationSlug: organization, projectSlug });
  const reported = state === 'from nectar' ? toReportTargets(asked) : [];
  const [picked, setPicked] = useState<string>();
  const [phase, setPhase] = useState<'as drawn' | 'running' | 'ran'>('as drawn');
  const [view, setView] = useState<SchemaDiffView>('diff');
  const [allErrors, setAllErrors] = useState(false);

  const first: Scene = scenes[state];
  const moved = picked !== undefined && picked !== first.target;
  // Running again clears what was out of date or couldn't run, and lands on the report as it fails.
  const settled: Scene =
    phase === 'ran' && (first.outOfDate || first.body === 'couldn’t run')
      ? { ...scenes.fails, targets: first.targets }
      : first;
  const scene: Scene = moved
    ? { ...scenes[sceneOf[picked] ?? 'fails'], target: picked, targets: first.targets }
    : phase === 'running'
      ? { ...settled, head: 'running', body: 'running' }
      : settled;

  const native = scene.body === 'native';
  const head = upgradeReportHeads[scene.head];
  const names = upgradeReportTargets[scene.targets ?? 'few'];
  const running = scene.body === 'running';
  const nothing = scene.body === 'nothing to compose';
  const failed = scene.body === 'couldn’t run';
  const outOfDate = !!scene.outOfDate && phase === 'as drawn' && !moved;

  // The target whose report shows: the one picked, or the first that fails.
  const liveTarget =
    reported.find(target => target.slug === picked) ??
    reported.find(target => target.composition.upgradeReport.status === 'FAILS') ??
    reported[0];
  const report = liveTarget?.composition.upgradeReport;

  const run = () => {
    if (liveTarget) {
      const refused = send(RunUpgradeReportDocument, {
        input: {
          target: {
            bySelector: {
              organizationSlug: organization,
              projectSlug,
              targetSlug: liveTarget.slug,
            },
          },
        },
      });
      if (refused) {
        toasts.add({ tone: 'danger', title: refused });
        return;
      }
    }
    setPhase('running');
    window.setTimeout(() => setPhase('ran'), 1200);
  };

  const errors = upgradeReportErrors[scene.errors ?? 'one'];
  const shown = allErrors ? errors : errors.slice(0, upgradeReportErrorsShown);
  const diff: UpgradeReportSection = {
    kind: 'diff',
    id: 'supergraph',
    before: supergraphBefore,
    after: supergraphAfter,
    view,
    onViewChange: setView,
    title: text.diff.title[native ? 'native' : 'version'],
    summary: text.diff.summary,
    download: { label: text.diff.download, onClick: () => {} },
    height: 300,
    labels: text.diff.labels,
  };
  const output = (results: UpgradeReportSection & { kind: 'results' }) => results;

  const sections: Partial<Record<Body, UpgradeReportSection[]>> = {
    fails: [
      {
        kind: 'errors',
        label: text.fix,
        count: errors.length,
        errors: shown,
        more:
          shown.length < errors.length
            ? {
                label: text.showMore(errors.length - shown.length),
                onClick: () => setAllErrors(true),
              }
            : undefined,
      },
      output({ kind: 'results', label: text.output.title, message: text.output.waiting }),
      output({ kind: 'results', label: text.contracts.title, message: text.contracts.skipped }),
    ],
    'output changes': [
      output({ kind: 'results', label: text.output.title, results: text.output.same }),
      { kind: 'changes', label: text.contractChanges.title, changes: text.contractChanges.changes },
      output({
        kind: 'results',
        label: text.contracts.other,
        count: 2,
        results: text.contracts.withoutPublicApi,
      }),
    ],
    ready: [
      output({ kind: 'results', label: text.output.title, results: text.output.same }),
      output({ kind: 'results', label: text.contracts.title, results: text.contracts.all }),
    ],
    'supergraph changed': [
      output({
        kind: 'results',
        label: text.output.title,
        results: text.output.supergraphChanged,
      }),
      diff,
    ],
    'contract fails': [
      output({ kind: 'results', label: text.output.title, results: text.output.same }),
      {
        kind: 'errors',
        label: text.fixIn('partner'),
        count: 1,
        errors: upgradeReportErrors.contract,
      },
      output({
        kind: 'results',
        label: text.contracts.other,
        count: 2,
        results: text.contracts.withoutPartner,
      }),
    ],
    native: [
      output({
        kind: 'results',
        label: text.output.title,
        results: text.output.supergraphChanged,
      }),
      diff,
    ],
  };

  const facts = upgradeReportFacts[scene.body].map(fact =>
    fact.label === 'Target' ? { ...fact, value: scene.target } : fact,
  );

  // What the page shows for nectar's report, in place of a drawn scene.
  const told = (() => {
    if (!liveTarget || !report) {
      return undefined;
    }
    const failing = report.contracts.filter(entry => entry.status === 'FAILS');
    const changed = report.contracts.filter(entry => entry.status === 'CHANGED');
    const kind =
      phase === 'running'
        ? 'running'
        : report.status === 'FAILS'
          ? 'fails'
          : report.status === 'CONTRACT_FAILS'
            ? 'contract fails'
            : report.status === 'NO_SCHEMA'
              ? 'nothing to compose'
              : report.status === 'NOT_TRIED'
                ? 'not tried'
                : changed.length > 0
                  ? 'output changes'
                  : report.supergraphChanged
                    ? 'supergraph changed'
                    : 'ready';
    const from = report.from.name;
    const to = report.to.name;
    const version = report.schemaVersion?.meta?.commit?.slice(0, 7);
    const { label: _, ...same } = text.output.same[0]!;
    const others = report.contracts
      .filter(entry => entry.status === 'SAME')
      .map(entry => ({ label: entry.contract.contractName, ...same }));
    const rest: UpgradeReportSection[] =
      others.length > 0
        ? [
            output({
              kind: 'results',
              label: text.contracts.other,
              count: others.length,
              results: others,
            }),
          ]
        : [];
    const found = report.errors.map(error => ({ message: error.message }));
    const some = allErrors ? found : found.slice(0, upgradeReportErrorsShown);
    const unchanged = output({
      kind: 'results',
      label: text.output.title,
      results: text.output.same,
    });
    const byKind: Record<typeof kind, UpgradeReportSection[]> = {
      running: [],
      'nothing to compose': [],
      'not tried': [],
      fails: [
        {
          kind: 'errors',
          label: text.fix,
          count: found.length,
          errors: some,
          more:
            some.length < found.length
              ? {
                  label: text.showMore(found.length - some.length),
                  onClick: () => setAllErrors(true),
                }
              : undefined,
        },
        output({
          kind: 'results',
          label: text.output.title,
          message: upgradeReportFor.waiting(liveTarget.slug),
        }),
        ...(report.contracts.length > 0
          ? [
              output({
                kind: 'results',
                label: text.contracts.title,
                message: upgradeReportFor.skipped(report.contracts.length),
              }),
            ]
          : []),
      ],
      'contract fails': [
        unchanged,
        ...failing.map(
          (entry): UpgradeReportSection => ({
            kind: 'errors',
            label: text.fixIn(entry.contract.contractName),
            count: entry.errors.length,
            errors: entry.errors.map(error => ({ message: error.message })),
          }),
        ),
        ...rest,
      ],
      'output changes': [
        unchanged,
        ...changed.map(
          (entry): UpgradeReportSection => ({
            kind: 'changes',
            label: upgradeReportFor.changesIn(entry.contract.contractName),
            changes: entry.changes,
          }),
        ),
        ...rest,
      ],
      'supergraph changed': [
        output({
          kind: 'results',
          label: text.output.title,
          results: text.output.supergraphChanged,
        }),
        {
          ...diff,
          before: report.supergraphBefore ?? '',
          after: report.supergraphAfter ?? '',
          title: upgradeReportFor.diffTitle(version ?? '', from, to),
        },
      ],
      ready: [
        unchanged,
        ...(others.length > 0
          ? [output({ kind: 'results', label: text.contracts.title, results: others })]
          : []),
      ],
    };
    const results = upgradeReportFor.result;
    const result =
      kind === 'contract fails'
        ? results['contract fails'](failing.length)
        : kind === 'fails' ||
            kind === 'nothing to compose' ||
            kind === 'not tried' ||
            kind === 'running'
          ? results[kind]
          : results.ready;
    const on = liveTarget.composition.version.name;
    return {
      kind,
      to,
      target: liveTarget.slug,
      head: upgradeReportFor.heads[kind]({
        target: liveTarget.slug,
        from,
        to,
        errors: found.length,
        contracts: (kind === 'contract fails' ? failing : changed).map(
          entry => entry.contract.contractName,
        ),
        due: report.to.defaultFrom ? longDateOf(report.to.defaultFrom) : undefined,
      }),
      sections: byKind[kind],
      facts: upgradeReportFor.facts(
        result,
        liveTarget.slug,
        version,
        [on, on === to ? from : to],
        report.to.build,
        report.durationMs && kind !== 'running' ? `${report.durationMs} ms` : undefined,
      ),
      status:
        kind === 'running'
          ? text.running
          : report.ranAt
            ? upgradeReportFor.ran(dayLabel(report.ranAt, nectar.now), timeOf(report.ranAt))
            : undefined,
      stale: report.isOutOfDate && kind !== 'running',
      empty: kind === 'nothing to compose' || kind === 'not tried',
      news: report.to.changes,
    };
  })();

  if (told) {
    return (
      <FixtureShell scope="project" {...shell} startOn={{ section: 'Composition' }}>
        {({ toolbar }) => (
          <PageWide
            toolbar={toolbar}
            head={
              <>
                <PageHead
                  titleKind="statement"
                  back={{ children: text.back, href: '#', ...backLink }}
                  overline={upgradeReportFor.overline(told.to)}
                  title={told.head.title}
                  lede={told.head.lede}
                />
                {told.stale ? (
                  <Banner
                    tone="warning"
                    lead={upgradeReportFor.outOfDate(told.target)}
                    action={{ label: text.run, onClick: run }}
                  >
                    {text.outOfDate.text}
                  </Banner>
                ) : null}
              </>
            }
            bar={
              <UpgradeReportControls
                targets={reported.map(target => ({ value: target.slug, label: target.slug }))}
                target={told.target}
                onTargetChange={target => {
                  setPicked(target);
                  setPhase('as drawn');
                  setAllErrors(false);
                }}
                status={told.status}
                copy={{
                  label: text.copy,
                  onClick: () => toasts.add({ tone: 'success', title: text.toasts.copied }),
                }}
                run={
                  told.kind === 'nothing to compose' || told.stale
                    ? undefined
                    : { label: text.run, onClick: run, disabled: told.kind === 'running' }
                }
                labels={{ target: text.target }}
              />
            }
            aside={
              <>
                <FactsBlock facts={told.facts} density="dense" labels={{ title: text.about }} />
                <CompositionNews
                  label={upgradeReportFor.news(told.to)}
                  notes={told.news}
                  link={{ children: text.news.link, href: docs }}
                />
              </>
            }
          >
            <UpgradeReport
              state={told.kind === 'running' ? 'running' : told.empty ? 'empty' : 'report'}
              sections={told.sections}
              empty={{
                title: told.kind === 'not tried' ? upgradeReportFor.notTried : text.empty.title,
                message:
                  told.kind === 'not tried' ? told.head.lede : upgradeReportFor.empty(told.to),
                docsLink: { label: text.empty.docs, href: docs },
              }}
              failed={text.failed}
              onRetry={run}
              labels={{ running: text.runningBlocks }}
            />
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  return (
    <FixtureShell scope="project" {...shell} startOn={{ section: 'Composition' }}>
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <>
              <PageHead
                titleKind="statement"
                back={{ children: text.back, href: '#', ...backLink }}
                overline={text.overline[native ? 'native' : 'version']}
                title={head.title}
                lede={head.lede}
              />
              {outOfDate ? (
                <Banner
                  tone="warning"
                  lead={text.outOfDate.lead}
                  action={{ label: text.run, onClick: run }}
                >
                  {text.outOfDate.text}
                </Banner>
              ) : null}
            </>
          }
          bar={
            <UpgradeReportControls
              targets={names.map(name => ({ value: name, label: name }))}
              target={scene.target}
              onTargetChange={target => {
                setPicked(target);
                setPhase('as drawn');
              }}
              status={
                running
                  ? text.running
                  : nothing || failed
                    ? undefined
                    : phase === 'ran' && !moved
                      ? text.ran.now
                      : outOfDate
                        ? text.ran.yesterday
                        : text.ran.today
              }
              copy={{
                label: text.copy,
                onClick: () => toasts.add({ tone: 'success', title: text.toasts.copied }),
              }}
              run={
                nothing || failed || outOfDate
                  ? undefined
                  : { label: text.run, onClick: run, disabled: running }
              }
              labels={{ target: text.target }}
            />
          }
          aside={
            <>
              <FactsBlock facts={facts} density="dense" labels={{ title: text.about }} />
              {native ? null : (
                <CompositionNews
                  label={text.news.title}
                  notes={text.news.notes}
                  link={{ children: text.news.link, href: docs }}
                />
              )}
            </>
          }
        >
          <UpgradeReport
            state={running ? 'running' : nothing ? 'empty' : failed ? 'failed' : 'report'}
            sections={sections[scene.body] ?? []}
            empty={{
              title: text.empty.title,
              message: text.empty.message,
              docsLink: { label: text.empty.docs, href: docs },
            }}
            failed={text.failed}
            onRetry={run}
            labels={{ running: text.runningBlocks }}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

export function ProjectUpgradeReport(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Report {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Upgrade report, on Page / Wide: the controls in the bar, About this report and
 * New in Composition 2 in the aside. `from nectar` shows the reports nectar has for the project
 * the shell is in, one per target, and Run again runs the report there. Every other `state` is one
 * of Figma's frames on drawn data: the target tabs move between reports, Run again runs for a
 * moment, and Show more opens the rest of the errors.
 */
export const ProjectUpgradeReportScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: {
      type: 'select',
      options: Object.keys(scenes) as SceneName[],
      default: 'from nectar',
    },
    ...sessionControls,
  }),
  render: ({ state, ...session }) => (
    <Session {...session}>
      <ProjectUpgradeReport key={state} state={state} />
    </Session>
  ),
});
