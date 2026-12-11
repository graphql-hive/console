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
import { FixtureShell, type FixtureLink } from '../../fixture-shell';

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
  /** Another trace, by its ID. It shows the drawn trace closest to it under its own ID. */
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
const shell = { scope: 'target', startOn: { section: 'Traces' } } as const;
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
  const page = tracePages[key];
  const id = traceRows.find(entry => trace && entry.id.startsWith(trace))?.id ?? page.id;
  const [ownSpan, setOwnSpan] = useState(state === 'span selected' ? drawnSpan : undefined);
  const [closed, setClosed] = useState(() => traceClosedAtFirst(key));
  const [retried, setRetried] = useState(false);
  const selected = onSpanChange ? givenSpan : ownSpan;
  const select = onSpanChange ?? setOwnSpan;

  const back = { children: text.back, href: '#', ...backLink };
  const known = !trace || traceRows.some(entry => entry.id.startsWith(trace));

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

  const spans = traceSpans(key, closed);
  const about = selected ? traceSpan(key, selected) : undefined;
  const { name } = page.operation;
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
                <SpanAttributes
                  attributes={traceResourceAttributes}
                  labels={{ title: text.resource }}
                />
              </>
            ) : (
              <>
                <FactsBlock
                  state={loading ? 'loading' : 'default'}
                  facts={page.facts}
                  labels={{ title: text.about }}
                />
                {loading ? null : (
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
              meta={loading ? undefined : text.timeline.count(page.spans)}
              loading={loading}
            >
              <TraceTimeline
                spans={spans}
                ticks={traceTicks(key)}
                selected={selected}
                onSelect={span => select(span === selected ? undefined : span)}
                onToggle={toggle}
                legend={traceLegend(key)}
                more={
                  'more' in page && closed.length > 0
                    ? {
                        text: `${text.timeline.shown(spans.length, page.spans)} ${page.more}`,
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

type Values = Pick<Props, 'state'>;

/**
 * Figma's Screen / Trace, on Page / Wide with the 301 aside: one request through the gateway and
 * every subgraph it called. The timeline draws each span when it ran, the blocks under it hold
 * what failed and the operation, and the aside says what the trace is, or what the selected span
 * is.
 */
export const TraceScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
  }),
  render: (values: Values) => <Trace key={values.state} {...values} />,
});
