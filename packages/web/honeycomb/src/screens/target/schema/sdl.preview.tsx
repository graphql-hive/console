import { useMemo, useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, ToastProvider } from '@graphql-hive/honeycomb-primitives';
import { CoordinateHoverCard } from '../../../components/blocks/schema/coordinate-hover-card';
import { SchemaSdl } from '../../../components/blocks/schema/schema-sdl';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { Stack } from '../../../components/layouts/stack/stack';
import { rangeLabel } from '../../../fixtures/dates';
import { toastLabels } from '../../../fixtures/labels';
import { Session, sessionControls, useAnswer, type SessionValues } from '../../../fixtures/nectar';
import {
  SchemaCoordinateDocument,
  toCoordinateUsage,
} from '../../../fixtures/queries/schema-explorer';
import { runResults, type RunResult } from '../../../fixtures/run-sheet';
import { schemaProjects, type SchemaProject } from '../../../fixtures/schema';
import {
  apiSchema,
  sdlAnnotations,
  sdlField,
  sdlFields,
  sdlHoverCard,
  sdlOptionsOf,
  sdlSchema,
  sdlSchemaOf,
  sdlTags,
  sdlText,
  sdlUsage,
  supergraph,
} from '../../../fixtures/schema-sdl';
import {
  coordinateUsageLabels,
  typePageText,
  type TypeField,
  type TypePage,
} from '../../../fixtures/schema-types';
import type { FixtureLink } from '../../fixture-shell';
import {
  fieldPasses,
  SchemaFrame,
  useSchemaSubgraphs,
  type SchemaFrameState,
} from './schema-frame';
import { useSchemaRun } from './schema-run';

export const nav: NavPath = 'Screens/Target/Schema/SDL';

const states = [
  'default',
  'latest publish did not compose',
  'no composed schema yet',
  'loading',
  'couldn’t load',
] as const;

type State = (typeof states)[number];

type Props = {
  state: State;
  /** Monolith has one schema, so no Schema filter. Stitching has services and no supergraph. */
  project: SchemaProject;
  /** The Schema filter the page opens with: `api`, `supergraph`, or a subgraph's name. */
  schema?: string;
  /** The selected field, as a schema coordinate: `User.fullName`. */
  selected?: string;
  /** A field's line was selected, or the selection was cleared. */
  onSelect: (coordinate: string | undefined) => void;
  /** The definition to scroll to on arriving, such as `User` from that type's page. */
  reveal?: string;
  /** Where a type's page is. */
  typeLink?: (name: string) => FixtureLink | undefined;
  /** Reference or SDL was picked in the bar. */
  onViewPick?: (view: 'reference' | 'sdl') => void;
  onOpenComposition?: () => void;
  /** What a run comes back with. Nothing is sent. */
  run?: RunResult;
  /** The composed schema is a few thousand lines long, to try the page's scrolling. */
  large?: boolean;
};

const text = sdlText;
const stay = {
  href: '#',
  onClick: (event: { preventDefault: () => void }) => event.preventDefault(),
};

type ContentProps = Omit<Props, 'schema' | 'onViewPick'> & {
  schema: string;
  frame: SchemaFrameState;
};

function Content({
  state,
  project,
  schema,
  selected,
  onSelect,
  reveal,
  typeLink,
  onOpenComposition,
  run = 'data',
  large,
  frame,
}: ContentProps): ReactElement {
  const [retried, setRetried] = useState(false);
  const runs = useSchemaRun(run);
  const composed = state !== 'latest publish did not compose';
  const source = frame.schema;
  // The large schema is invented to try the scrolling; every other SDL is the target's own.
  const shown = useMemo(
    () =>
      large
        ? sdlSchema(schema, project, composed, large)
        : sdlSchemaOf(
            schema,
            project,
            { ...source.sdl, pages: Object.values(source.pages) },
            composed,
          ),
    [schema, project, composed, large, source],
  );
  const real = toCoordinateUsage(
    useAnswer(SchemaCoordinateDocument, { ...frame.asked, coordinate: selected ?? 'Query' }),
  );
  const own = schema !== apiSchema && schema !== supergraph;
  const annotations = useMemo(() => sdlAnnotations(shown.types), [shown]);
  const tags = useMemo(() => (own ? sdlTags(shown.types) : undefined), [own, shown]);
  const { filters, filtered } = frame;
  // The SDL view always shows the whole schema, so a filter dims what it would have hidden.
  const dimmed = useMemo(
    () =>
      filtered
        ? new Set(
            sdlFields(shown.types)
              .filter(({ field }) => !fieldPasses(field, undefined, filters))
              .map(({ page, field }) => `${page.name}.${field.name}`),
          )
        : undefined,
    [filtered, filters, shown],
  );

  const nothing = { labels: coordinateUsageLabels(''), empty: text.empty };
  const picked = sdlField(shown.types, selected);

  const fieldTray = (page: TypePage, field: TypeField, coordinate: string) => {
    const { rows: drawn, tryable, ...usage } = sdlUsage(page, field, project, frame.rangeWords);
    // Who asked for the field is nectar's answer; the chart keeps the page's shape.
    const rows = drawn && real ? real.operations : drawn;
    return {
      ...usage,
      clients: usage.clients && real ? { items: real.clients } : usage.clients,
      action: tryable
        ? { label: typePageText.tryField, onClick: () => runs.tryField(coordinate) }
        : undefined,
      link: { ...(typeLink?.(page.name) ?? stay), children: text.openType },
      operations: rows ? { rows, ...runs.operations } : undefined,
    };
  };

  if ((state === 'couldn’t load' && !retried) || source.absent) {
    return (
      <SchemaSdl
        sdl=""
        usage={nothing}
        empty={{
          icon: 'warning',
          title: text.failed.title,
          body: text.failed.body,
          action: { label: text.failed.retry, onClick: () => setRetried(true) },
        }}
      />
    );
  }
  // Nothing composed, but each subgraph's own SDL is still there to read.
  if ((state === 'no composed schema yet' || source.unpublished) && !own) {
    return (
      <SchemaSdl
        sdl=""
        usage={nothing}
        empty={{
          icon: 'cube',
          title: text.notComposed.emptyTitle,
          body: text.notComposed.emptyBody(project),
        }}
      />
    );
  }

  return (
    <Stack gap={4}>
      {composed ? null : (
        <Banner
          tone="warning"
          link={{
            label: typePageText.notices.notComposed.link,
            onClick: () => onOpenComposition?.(),
          }}
        >
          {typePageText.notices.notComposed.text}
        </Banner>
      )}
      <SchemaSdl
        sdl={state === 'loading' ? '' : shown.sdl}
        loading={state === 'loading'}
        annotations={annotations}
        annotationLabel={text.requests}
        tags={tags}
        dimmed={dimmed}
        selected={picked ? selected : undefined}
        onSelect={coordinate =>
          onSelect(sdlField(shown.types, coordinate) ? coordinate : undefined)
        }
        reveal={reveal ? { coordinate: reveal, nonce: 1 } : undefined}
        typeHref={name => typeLink?.(name)?.href}
        renderHover={coordinate => {
          const found = sdlField(shown.types, coordinate);
          return found ? (
            <CoordinateHoverCard
              {...sdlHoverCard(found.page, found.field, project, frame.rangeWords)}
              links={[
                { ...(typeLink?.(found.page.name) ?? stay), children: text.openType },
                {
                  ...stay,
                  onClick: event => {
                    event.preventDefault();
                    runs.tryField(coordinate);
                  },
                  children: text.tryIt,
                },
              ]}
            />
          ) : null;
        }}
        status={shown.status}
        usage={picked && selected ? fieldTray(picked.page, picked.field, selected) : nothing}
      />
      {runs.sheet}
    </Stack>
  );
}

export function Sdl({ schema: start, onViewPick, ...content }: Props): ReactElement {
  const { project, state } = content;
  const options = sdlOptionsOf(project, useSchemaSubgraphs());
  const [picked, setPicked] = useState(start ?? apiSchema);
  const schema = options.some(option => option.value === picked) ? picked : apiSchema;
  const own = schema !== apiSchema && schema !== supergraph;
  return (
    <SchemaFrame
      status="all"
      view="list"
      project={project}
      onViewPick={onViewPick}
      sdl={{
        head: frame => {
          const range = rangeLabel(frame.filters.range);
          const head =
            state === 'no composed schema yet' && !own
              ? { title: text.notComposed.title, lede: text.notComposed.lede(project) }
              : text.head(schema, project, range);
          return state === 'couldn’t load' ? null : (
            <PageHead
              titleKind="statement"
              overline={`Schema · ${range}`}
              title={head.title}
              lede={head.lede}
              loading={state === 'loading'}
            />
          );
        },
        schema:
          options.length > 0
            ? {
                value: schema,
                onValueChange: value => {
                  setPicked(value);
                  content.onSelect(undefined);
                },
                options,
              }
            : undefined,
      }}
    >
      {frame => <Content key={schema} {...content} schema={schema} frame={frame} />}
    </SchemaFrame>
  );
}

type Values = {
  state: State;
  project: SchemaProject;
  schema: 'API schema' | 'Supergraph' | 'users';
  selected: 'none' | 'field';
  run: RunResult;
  size: 'drawn' | 'large';
};

const schemaValues = { 'API schema': apiSchema, Supergraph: supergraph, users: 'users' };

/** The screen outside a router: it holds the selected field itself. */
export function SchemaSdlView({ schema, selected: start, size, ...values }: Values): ReactElement {
  const [selected, setSelected] = useState(start === 'field' ? 'User.fullName' : undefined);
  return (
    <ToastProvider labels={toastLabels}>
      <Sdl
        {...values}
        schema={schemaValues[schema]}
        selected={selected}
        onSelect={setSelected}
        large={size === 'large'}
      />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Schema / SDL, on Page / Wide: the whole schema as text in Apiary's viewer, with
 * requests beside every field and the selected field's usage in the tray. Select a line to fill the
 * tray, and hover a field for its card. The viewer is as tall as the schema and scrolls with the
 * page; the tray stays at the top and scrolls inside itself when it is taller than the window. `schema` is the Schema filter the page opens with: a
 * subgraph shows its own SDL, all from nectar's storefront schema. A filter from the Filter menu dims
 * the lines it would hide. `project` is the kind of project: Monolith has no Schema filter, and
 * Stitching has services and no supergraph. Loading isn't drawn: it is the viewer's own. `size`
 * set to large makes the composed schema a few thousand lines, invented, to try the scrolling.
 */
export const SchemaSdlScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    project: { type: 'radio', options: schemaProjects, default: 'federation' },
    schema: {
      type: 'radio',
      options: ['API schema', 'Supergraph', 'users'],
      default: 'API schema',
    },
    selected: { type: 'radio', options: ['none', 'field'], default: 'field' },
    run: { type: 'radio', options: runResults, default: 'data' },
    size: { type: 'radio', options: ['drawn', 'large'], default: 'drawn' },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }: Values & SessionValues) => (
    <Session viewAs={viewAs} reset={reset}>
      <SchemaSdlView
        key={`${values.state} ${values.project} ${values.schema} ${values.selected} ${values.size}`}
        {...values}
      />
    </Session>
  ),
});
