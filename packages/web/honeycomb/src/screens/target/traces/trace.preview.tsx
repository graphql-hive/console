import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, Link } from '@graphql-hive/honeycomb-primitives';
import { Block } from '../../../components/blocks/block/block';
import { FactsBlock } from '../../../components/blocks/facts-block/facts-block';
import { OperationBlock } from '../../../components/blocks/insights/operation-block';
import { AlertLinks } from '../../../components/blocks/metric-alerts/alert-sends-to';
import { SpanAttributes } from '../../../components/blocks/traces/span-attributes';
import { TraceError } from '../../../components/blocks/traces/trace-error';
import { TraceTimeline } from '../../../components/blocks/traces/trace-timeline';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { dataBlockLabels } from '../../../fixtures/labels';
import { Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  toTraceLegend,
  toTracePage,
  toTraceSpan,
  toTraceSpans,
  toTraceTicks,
  TraceDocument,
  TracesAccessDocument,
  TraceSceneDocument,
} from '../../../fixtures/queries/traces';
import {
  traceClosedAtFirst,
  traceLegend,
  tracePages,
  tracePageText,
  traceResourceAttributes,
  traceSpan,
  traceSpans,
  traceTicks,
  type TracePageKey,
} from '../../../fixtures/trace-pages';
import { traceRows } from '../../../fixtures/traces';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Traces/Trace';

const states = [
  'default',
  'span selected',
  'no errors',
  'long trace',
  'loading',
  'not found',
  'couldn’t load',
] as const;

type Props = {
  state: (typeof states)[number];
  /**
   * The trace, by its whole ID. Left out, it is the target's latest trace of the kind `state` asks
   * for, and the one Figma draws where the target has none.
   */
  trace?: string;
  /** The selected span's `id`. With `onSpanChange` the host holds it, as a router does. */
  span?: string;
  onSpanChange?: (span: string | undefined) => void;
  backLink?: FixtureLink;
  /** Where the operation's numbers are in Insights. */
  insightsLink?: (operation: string) => FixtureLink;
  /** Where the operation's traces are: all of them, or the ones with errors. */
  tracesLink?: (operation: string, errors: boolean) => FixtureLink;
};

const text = tracePageText;
const frame = { scope: 'target', startOn: { section: 'Traces' } } as const;
// Figma's selected span: the call to payments.
const drawnSpan = '0.0.3.3';

const pageOf = (state: Props['state'], trace: string | undefined): TracePageKey => {
  const row = trace ? traceRows.find(entry => entry.id.startsWith(trace)) : undefined;
  const drawn = (Object.keys(tracePages) as TracePageKey[]).find(
    key => row && tracePages[key].id.startsWith(row.id.slice(0, 8)),
  );
  return (
    drawn ??
    (row
      ? row.ok
        ? 'ok'
        : 'failed'
      : state === 'no errors'
        ? 'ok'
        : state === 'long trace'
          ? 'long'
          : 'failed')
  );
};

export function Trace({
  state,
  trace,
  span: givenSpan,
  onSpanChange,
  backLink,
  insightsLink,
  tracesLink,
}: Props): ReactElement {
  const key = pageOf(state, trace);
  const drawn = tracePages[key];
  const { organization, project, target, shell: place } = useScreenPlace('target');
  const shell = { ...frame, ...place };
  const reference = {
    bySelector: { organizationSlug: organization, projectSlug: project, targetSlug: target },
  };
  const tracing =
    useAnswer(TracesAccessDocument, { target: reference })?.target?.viewerCanAccessTraces === true;
  // The scene's trace: the latest that failed, the latest that didn't, or the longest.
  const scene = useAnswer(TraceSceneDocument, {
    target: reference,
    filter: state === 'long trace' ? undefined : { success: [state === 'no errors'] },
    sort:
      state === 'long trace'
        ? { sort: 'DURATION' as const, direction: 'DESC' as const }
        : { sort: 'TIMESTAMP' as const, direction: 'DESC' as const },
  })?.target?.traces.edges[0]?.node.id;
  const asked = useAnswer(TraceDocument, { target: reference, id: trace ?? scene ?? '' })?.target
    ?.trace;
  const live = tracing && asked ? toTracePage(asked) : undefined;
  const page = live ?? drawn;
  const id =
    live?.id ?? traceRows.find(entry => trace && entry.id.startsWith(trace))?.id ?? drawn.id;
  const [ownSpan, setOwnSpan] = useState(state === 'span selected' ? drawnSpan : undefined);
  const [closedSpans, setClosedSpans] = useState<{ of: string; spans: string[] }>(() => ({
    of: live?.id ?? key,
    spans: live ? [] : traceClosedAtFirst(key),
  }));
  // Another trace starts with every span open, as Figma's start with theirs.
  const closed =
    closedSpans.of === (live?.id ?? key) ? closedSpans.spans : live ? [] : traceClosedAtFirst(key);
  const setClosed = (spans: string[]) => setClosedSpans({ of: live?.id ?? key, spans });
  const [retried, setRetried] = useState(false);
  // Span selected picks Figma's span on Figma's trace, and the slowest subgraph call on a real one.
  const sceneSpan =
    live && ownSpan === drawnSpan
      ? [...live.flats].filter(span => span.depth > 0).sort((a, b) => b.ms - a.ms)[0]?.id
      : ownSpan;
  const selected = onSpanChange ? givenSpan : sceneSpan;
  const select = onSpanChange ?? setOwnSpan;

  const back = { children: text.back, href: '#', ...backLink };
  const known = live !== undefined || !trace || traceRows.some(entry => entry.id.startsWith(trace));

  if (state === 'not found' || !known) {
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide
            toolbar={toolbar}
            head={<PageHead back={back} title={text.notFound.title} lede={text.notFound.lede} />}
          >
            {null}
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const head = (
    <PageHead
      back={back}
      overline={text.overline(id)}
      title={failed ? text.couldntLoad : page.title}
      lede={failed ? undefined : page.lede}
      loading={loading}
    />
  );

  if (failed) {
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide toolbar={toolbar} head={head}>
            <Banner tone="danger" action={{ label: 'Retry', onClick: () => setRetried(true) }}>
              {text.couldntLoad}
            </Banner>
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  const spans = live ? toTraceSpans(live, closed) : traceSpans(key, closed);
  const about = !selected
    ? undefined
    : live
      ? toTraceSpan(live, selected)
      : (found => (found ? { ...found, resource: traceResourceAttributes } : undefined))(
          traceSpan(key, selected),
        );
  const { name } = page.operation;
  const spanCount = live ? live.flats.length : drawn.spans;
  const toggle = (span: string) =>
    setClosed(closed.includes(span) ? closed.filter(other => other !== span) : [...closed, span]);

  return (
    <FixtureShell {...shell}>
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={head}
          aside={
            about ? (
              <>
                <Link
                  kind="back"
                  render={<button type="button" />}
                  onClick={() => select(undefined)}
                >
                  {text.about}
                </Link>
                <FactsBlock facts={about.facts} labels={{ title: about.name }} />
                <SpanAttributes attributes={about.attributes} labels={{ title: text.attributes }} />
                <SpanAttributes attributes={about.resource} labels={{ title: text.resource }} />
              </>
            ) : (
              <>
                <FactsBlock
                  state={loading ? 'loading' : 'default'}
                  facts={page.facts}
                  labels={{ title: text.about }}
                />
                {loading || !name ? null : (
                  <AlertLinks
                    links={[
                      {
                        id: 'insights',
                        children: text.insights,
                        href: '#',
                        ...insightsLink?.(name),
                      },
                      {
                        id: 'all',
                        children: text.all(name),
                        href: '#',
                        ...tracesLink?.(name, false),
                      },
                      {
                        id: 'errors',
                        children: text.withErrors(name),
                        href: '#',
                        ...tracesLink?.(name, true),
                      },
                    ]}
                    labels={{ title: text.more(name) }}
                  />
                )}
              </>
            )
          }
        >
          {/* Figma sets the timeline 40px over the blocks under it, and those 16px apart. */}
          <Stack gap={10}>
            <Block
              variant="panel"
              label={text.timeline.title}
              meta={loading ? undefined : text.timeline.count(spanCount)}
              loading={loading}
            >
              <TraceTimeline
                spans={spans}
                ticks={live ? toTraceTicks(live) : traceTicks(key)}
                selected={selected}
                onSelect={span => select(span === selected ? undefined : span)}
                onToggle={toggle}
                legend={live ? toTraceLegend(live) : traceLegend(key)}
                more={
                  !live && 'more' in drawn && closed.length > 0
                    ? {
                        text: `${text.timeline.shown(spans.length, drawn.spans)} ${drawn.more}`,
                        action: { label: text.timeline.expandAll, onClick: () => setClosed([]) },
                      }
                    : undefined
                }
                labels={text.timeline}
              />
            </Block>
            <Stack gap={4}>
              {page.errors.length > 0 && !loading ? (
                <Block label={text.errors} count={page.errors.length}>
                  <Stack gap={2}>
                    {page.errors.map(({ id: error, ...rest }) => (
                      <TraceError key={error} {...rest} />
                    ))}
                  </Stack>
                </Block>
              ) : null}
              <OperationBlock
                variant="open"
                state={loading ? 'loading' : 'populated'}
                body={page.operation.body}
                meta={loading ? undefined : page.operation.hash}
                lineNumbers
                labels={{ ...dataBlockLabels(text.operation), title: text.operation }}
              />
            </Stack>
          </Stack>
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Trace, on Page / Wide with the 301 aside, with one of the target's traces from
 * nectar: one request through the gateway and every subgraph it called. `state` picks the latest
 * trace that failed, the latest that didn't or the longest, and Figma's where the target has none. The timeline draws each span when it ran, the blocks under it hold
 * what failed and the operation, and the aside says what the trace is, or what the selected span
 * is.
 */
export const TraceScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    ...sessionControls,
  }),
  render: ({ state, ...session }) => (
    <Session {...session}>
      <Trace key={state} state={state} />
    </Session>
  ),
});
