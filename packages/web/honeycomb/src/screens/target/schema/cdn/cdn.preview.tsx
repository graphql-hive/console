import { useMemo, useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, ToastProvider, useCopied, useToast } from '@graphql-hive/honeycomb-primitives';
import { BlockSkeleton } from '../../../../components/blocks/block/block-skeleton';
import { CdnConnect } from '../../../../components/blocks/cdn/cdn-connect';
import { CdnFiles } from '../../../../components/blocks/cdn/cdn-files';
import { CdnNote } from '../../../../components/blocks/cdn/cdn-note';
import { ControlsRow } from '../../../../components/layouts/controls-row/controls-row';
import { PageHead } from '../../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../../components/layouts/page/page';
import { Stack } from '../../../../components/layouts/stack/stack';
import { DropdownButton } from '../../../../components/navigation/dropdown-button/dropdown-button';
import {
  cdn,
  cdnArtifacts,
  cdnCommands,
  cdnDocs,
  cdnExample,
  cdnGateways,
  defaultGraph,
  manifestExample,
  type CdnGateway,
} from '../../../../fixtures/cdn';
import { toastLabels } from '../../../../fixtures/labels';
import { Session, sessionControls, useAnswer } from '../../../../fixtures/nectar';
import { TargetCdnDocument, toCdnPlace } from '../../../../fixtures/queries/cdn';
import { schemaProjects, type SchemaProject } from '../../../../fixtures/schema';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Schema/CDN';

const states = [
  'default',
  'no contracts',
  'nothing published yet',
  'loading',
  'couldn’t load',
] as const;
// The contracts nectar's storefront has.
const graphs = [defaultGraph, 'public-api', 'partner-api'] as const;
const gateways = cdnGateways.map(gateway => gateway.value);
const examples = ['closed', 'open'] as const;

type Props = {
  state: (typeof states)[number];
  project: SchemaProject;
  /** The graph whose files show. With `onGraphChange` the host holds it, as a router does. */
  graph?: string;
  onGraphChange?: (graph: string) => void;
  /** The gateway the command is for. With `onGatewayChange` the host holds it. */
  gateway?: CdnGateway;
  onGatewayChange?: (gateway: CdnGateway) => void;
  /** The manifest's example, under the files. */
  example?: (typeof examples)[number];
  /** Where Open version goes. */
  versionLink?: FixtureLink;
  /** Where CDN Tokens goes. */
  tokensLink?: FixtureLink;
};

const text = cdn;
const isGateway = (value: string): value is CdnGateway =>
  (gateways as readonly string[]).includes(value);

export function Cdn({
  state,
  project,
  graph: givenGraph,
  onGraphChange,
  gateway: givenGateway,
  onGatewayChange,
  example = 'closed',
  versionLink,
  tokensLink,
}: Props): ReactElement {
  const toasts = useToast();
  const [retried, setRetried] = useState(false);
  const loading = state === 'loading';
  const { organization, project: placedProject, target, shell } = useScreenPlace('target');
  const answer = useAnswer(TargetCdnDocument, {
    organizationSlug: organization,
    projectSlug: placedProject,
    targetSlug: target,
  });
  const place = useMemo(() => toCdnPlace(answer), [answer]);
  const failed = (state === 'couldn’t load' && !retried) || place.absent;
  const nothingYet = state === 'nothing published yet' || place.nothingYet;
  const federation = project === 'federation';
  const contracts = federation && state !== 'no contracts' ? place.contracts : [];

  const [ownGraph, setOwnGraph] = useState(givenGraph ?? defaultGraph);
  const asked = (onGraphChange ? givenGraph : ownGraph) ?? defaultGraph;
  const graph = contracts.includes(asked) ? asked : defaultGraph;
  const setGraph = onGraphChange ?? setOwnGraph;
  const [ownGateway, setOwnGateway] = useState<CdnGateway>(givenGateway ?? 'hive-gateway');
  const gateway = (onGatewayChange ? givenGateway : ownGateway) ?? 'hive-gateway';
  const setGateway = onGatewayChange ?? setOwnGateway;
  const [exampleOpen, setExampleOpen] = useState(example === 'open');
  const [copied, markCopied] = useCopied<string>(1500);

  const url = place.urlOf(graph);
  const mirror = place.urlOf(defaultGraph).replace('//cdn.', '//cdn-mirror.');
  const copy = (name: string, value: string) => ({
    label: copied === name ? text.copied : text.copy,
    onClick: () => {
      void navigator.clipboard?.writeText(value);
      markCopied(name);
    },
  });
  const copyUrl = (value: string) => () => {
    void navigator.clipboard?.writeText(value);
    toasts.add({ tone: 'success', title: text.urlCopied });
  };

  const artifacts = cdnArtifacts[project];
  const first = artifacts[0]!;
  const command = cdnCommands[gateway](url);
  const curl = cdnExample(url, first.path);
  const onContract = graph !== defaultGraph;
  const showExample = exampleOpen && !onContract && artifacts.some(artifact => artifact.example);

  return (
    <FixtureShell scope="target" startOn={{ section: 'Schema', page: 'CDN' }} {...shell}>
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <>
              <PageHead
                titleKind="name"
                overline={text.overline}
                title={text.title}
                lede={text.lede(project)}
                docsLink={{ kind: 'external', target: '_blank', rel: 'noreferrer', ...text.docs }}
              />
              {failed ? (
                // Figma draws no failed load.
                <Banner
                  tone="danger"
                  action={{ label: text.retry, onClick: () => setRetried(true) }}
                >
                  {text.failed}
                </Banner>
              ) : null}
              {nothingYet && !failed ? <Banner tone="info">{text.nothingYet}</Banner> : null}
            </>
          }
          bar={
            contracts.length > 0 && !failed ? (
              <ControlsRow
                leading={
                  // Figma draws the picker closed: its menu is a plain one.
                  <DropdownButton
                    size="sm"
                    icon="graph"
                    aria-label={text.graph.label}
                    items={[
                      {
                        type: 'radio',
                        value: graph,
                        onValueChange: setGraph,
                        options: [
                          { value: defaultGraph, label: text.graph.default },
                          ...contracts.map(name => ({ value: name, label: name })),
                        ],
                      },
                    ]}
                  >
                    {onContract ? graph : text.graph.default}
                  </DropdownButton>
                }
              />
            ) : undefined
          }
          aside={
            failed ? undefined : (
              <>
                {loading || nothingYet ? null : (
                  <CdnNote
                    title={text.serving.title}
                    link={{ label: text.serving.link, href: '#', ...versionLink }}
                  >
                    {text.serving.text(project)}
                  </CdnNote>
                )}
                <CdnNote
                  title={text.token.title}
                  link={{ label: text.token.link, href: '#', ...tokensLink }}
                >
                  {text.token.text}
                </CdnNote>
                <CdnNote
                  title={text.mirror.title}
                  code={mirror}
                  copy={{ label: text.copy, onClick: copyUrl(mirror) }}
                >
                  {text.mirror.text}
                </CdnNote>
              </>
            )
          }
        >
          {failed ? null : loading ? (
            <BlockSkeleton kind="rows" />
          ) : (
            <Stack gap={6}>
              {federation ? (
                <CdnConnect
                  gateways={cdnGateways}
                  gateway={gateway}
                  onGatewayChange={next => (isGateway(next) ? setGateway(next) : undefined)}
                  command={{
                    fileName: text.command,
                    lines: command,
                    copy: copy('command', command.join('\n')),
                  }}
                  docs={cdnDocs[gateway]}
                  labels={text.connect}
                />
              ) : null}
              <CdnFiles
                example={{
                  fileName: text.example,
                  lines: curl,
                  copy: copy('example', curl.join('\n')),
                }}
                artifacts={artifacts.map(artifact => {
                  const missing = onContract && artifact.defaultOnly;
                  return {
                    id: artifact.id,
                    name: artifact.name,
                    description: missing ? text.defaultOnly : artifact.description,
                    path: artifact.path,
                    example:
                      artifact.example && !missing
                        ? {
                            label: exampleOpen ? text.hideExample : text.showExample,
                            onClick: () => setExampleOpen(now => !now),
                          }
                        : undefined,
                    copy: missing
                      ? undefined
                      : { label: text.copyUrl, onClick: copyUrl(`${url}${artifact.path}`) },
                  };
                })}
                artifactExample={
                  showExample
                    ? { fileName: text.exampleResponse, lines: manifestExample }
                    : undefined
                }
                labels={text.files}
              />
            </Stack>
          )}
        </PageWide>
      )}
    </FixtureShell>
  );
}

export function TargetCdn(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Cdn {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / CDN, on Page / Wide: how to point a gateway at a graph on the CDN, and every
 * file the graph has there. A contract's graph has its own URL and fewer files; a Monolith or
 * Stitching target has files only. The addresses and the contracts are the target's in nectar.
 */
export const CdnScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    project: { type: 'radio', options: schemaProjects, default: 'federation' },
    graph: { type: 'select', options: graphs, default: defaultGraph },
    gateway: { type: 'select', options: gateways, default: 'hive-gateway' },
    example: { type: 'radio', options: examples, default: 'closed' },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <TargetCdn key={`${Object.values(values).join('-')} ${viewAs} ${reset}`} {...values} />
    </Session>
  ),
});
