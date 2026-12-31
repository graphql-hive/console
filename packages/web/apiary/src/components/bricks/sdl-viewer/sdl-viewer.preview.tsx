import { useState } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import {
  demoAnnotations,
  demoSdl,
  demoSubgraphSdl,
  demoTags,
  demoUnused,
} from '../../../testing/demo';
import { typography, vars } from '../../../theme';
import type { SdlMessage } from '../sdl-shared/message-rows';
import { makeLineData, makeSupergraph, subgraphSdl } from './__fixtures__/sdl';
import { SdlViewer } from './sdl-viewer';

export const nav: NavPath = 'Bricks/SDL Viewer';

// The viewer fills its parent, so previews get a bounded box to render into.
const Frame = ({ children }: React.PropsWithChildren) => (
  <div style={{ height: 560, width: '100%' }}>{children}</div>
);

export const Subgraph = createPreview({
  label: 'Subgraph SDL',
  controls: { format: { type: 'boolean', default: false } },
  render: values => (
    <Frame>
      <SdlViewer sdl={demoSubgraphSdl} format={values.format} frame="bordered" />
    </Frame>
  ),
});

// Type links go nowhere real; the hash shows in the status bar on hover.
const typeHref = (name: string) =>
  /^[A-Z]/.test(name) && !['String', 'Int', 'Float', 'Boolean', 'ID'].includes(name)
    ? `#types/${name}`
    : undefined;

// Host content, loosely after the design: the brick only supplies the card.
const muted = { color: vars.text.tertiary };
const eyebrow = { ...typography.overline, ...muted };
const mono = { fontFamily: vars.font.mono };

const HoverContent = ({
  coordinate,
  data,
}: {
  coordinate: string;
  data: ReturnType<typeof makeLineData>;
}) => {
  const typeName = coordinate.split('.')[0] ?? coordinate;
  const href = typeHref(typeName);
  const annotation = data.annotations.get(coordinate);
  const tag = data.tags.get(coordinate);
  return (
    <div style={{ display: 'grid', gap: 10, padding: vars.space[4] }}>
      <span style={eyebrow}>
        {coordinate.includes('.') ? 'Field' : 'Type'} · defined in users
        {tag ? ` · ${tag.label}` : ''}
      </span>
      <span style={mono}>{coordinate}</span>
      <span>
        {annotation?.ratio
          ? `In ${annotation.value} requests in the last 30 days.`
          : 'Not requested in the last 30 days.'}
        {annotation?.error &&
          ` ${annotation.error.replace(' errors', '')} of resolutions returned an error.`}
      </span>
      {href && <a href={href}>Open the type →</a>}
    </div>
  );
};

// Selection is the host's: the line below echoes what onSelect reported.
const Annotated = ({
  sdl,
  dim,
  revealTo,
  lineData,
}: {
  sdl: string;
  dim: boolean;
  revealTo: string;
  /** What to say about each line. Made up from the SDL when left out. */
  lineData?: ReturnType<typeof makeLineData>;
}) => {
  // eslint-disable-next-line react/hook-use-state
  const [data] = useState(() => lineData ?? makeLineData(sdl));
  const [selected, setSelected] = useState<string>();
  const [reveal, setReveal] = useState<{ coordinate: string; nonce: number }>();
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: 8,
        width: '100%',
      }}
    >
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button
          size="sm"
          onClick={() =>
            setReveal(last => ({
              coordinate: revealTo,
              nonce: (last?.nonce ?? 0) + 1,
            }))
          }
        >
          Reveal {revealTo}
        </Button>
        <code>selected: {selected ?? 'none'}</code>
      </div>
      <Frame>
        <SdlViewer
          sdl={sdl}
          annotations={data.annotations}
          annotationLabel="Requests"
          tags={data.tags}
          dimmed={dim ? data.dimmed : undefined}
          selected={selected}
          onSelect={setSelected}
          reveal={reveal}
          typeHref={typeHref}
          renderHover={coordinate => <HoverContent coordinate={coordinate} data={data} />}
          status={`${data.annotations.size.toLocaleString()} coordinates`}
          frame="bordered"
        />
      </Frame>
    </div>
  );
};

// The demo project's API schema with what its traffic says: requests in the last 30 days, the
// subgraph that owns a field, and the unused fields dimmed.
const demoLineData = {
  annotations: new Map(
    [...demoAnnotations].map(([coordinate, { value, ratio }]) => [
      coordinate,
      { value: ratio === 0 ? 'unused' : value.replace(' requests', ''), ratio },
    ]),
  ),
  tags: demoTags,
  dimmed: demoUnused,
};

export const Annotations = createPreview({
  label: 'Annotations and tags',
  controls: { dim: { type: 'boolean', default: false } },
  render: values => (
    <Annotated sdl={demoSdl} dim={values.dim} revealTo="Product" lineData={demoLineData} />
  ),
});

const subgraphAnnotations = makeLineData(subgraphSdl).annotations;

// On the lines that open and close a fold, and two on one line.
const messages: SdlMessage[] = [
  {
    line: 4,
    tone: 'warning',
    text: 'User has no owner',
    code: 'require-owner',
  },
  {
    line: 5,
    tone: 'warning',
    text: 'User.id needs a description',
    code: 'require-description',
  },
  {
    line: 8,
    tone: 'danger',
    text: 'User.email is deprecated without a removal date',
    code: 'require-deprecation-date',
  },
  {
    line: 8,
    tone: 'warning',
    text: 'User.email needs a description. Say what the address is for, whether it has been verified, who may read it, and what a client should show when it is missing, so nobody has to ask the team that owns it.',
    code: 'require-description',
  },
  { line: 11, tone: 'warning', text: 'User has no updatedAt field' },
];

export const Messages = createPreview({
  label: 'Messages',
  controls: { annotated: { type: 'boolean', default: false } },
  render: values => (
    <Frame>
      <SdlViewer
        sdl={subgraphSdl}
        messages={messages}
        annotations={values.annotated ? subgraphAnnotations : undefined}
        annotationLabel={values.annotated ? 'Requests' : undefined}
        renderHover={coordinate => <div style={{ padding: vars.space[4] }}>{coordinate}</div>}
        frame="bordered"
      />
    </Frame>
  ),
});

// About 4,000 types: tens of thousands of lines with long @join__field lines.
const supergraph = makeSupergraph(4000);

export const LargeSupergraph = createPreview({
  label: 'Large supergraph',
  render: () => (
    <Frame>
      <SdlViewer sdl={supergraph} frame="bordered" />
    </Frame>
  ),
});

export const LargeSupergraphAnnotated = createPreview({
  label: 'Large supergraph, annotated',
  controls: { dim: { type: 'boolean', default: false } },
  render: values => <Annotated sdl={supergraph} dim={values.dim} revealTo="Type2000" />,
});

export const Loading = createPreview({
  label: 'Loading',
  controls: { loading: { type: 'boolean', default: true } },
  render: values => (
    <Frame>
      <SdlViewer
        sdl={values.loading ? '' : subgraphSdl}
        loading={values.loading}
        annotations={values.loading ? undefined : subgraphAnnotations}
        annotationLabel="Requests"
        status="Loaded"
        frame="bordered"
      />
    </Frame>
  ),
});

export const Empty = createPreview({
  label: 'Empty',
  render: () => (
    <Frame>
      <SdlViewer sdl="" status="No schema" frame="bordered" />
    </Frame>
  ),
});
