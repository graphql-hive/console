import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { graphiqlTestSchema, performanceTestSchema } from '../../../shared';
import { demoOperation, demoSchema } from '../../../testing/demo';
import { makeLargeDocument } from './codemirror/__fixtures__/large-doc';
import { Editor } from './editor';

export const nav: NavPath = 'Bricks/Editor';

// The Editor fills its parent, so previews get a bounded box to render into.
const EditorFrame = ({ children }: React.PropsWithChildren) => (
  <div style={{ height: 480, width: '100%' }}>{children}</div>
);

const graphqlDoc = `# Schema-aware: try Ctrl-Space, hover fields, or type an unknown field.
${demoOperation.query}`;

const json5Doc = `{
  // JSON5 supports comments and trailing commas
  name: 'apiary',
  version: 1,
  languages: ['graphql', 'json5', 'typescript', 'javascript'],
}
`;

const typescriptDoc = `type Point = { x: number; y: number }

const distance = (a: Point, b: Point): number => {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return Math.sqrt(dx * dx + dy * dy)
}
`;

const javascriptDoc = `const greet = (name) => {
  return \`Hello, \${name}!\`
}

console.log(greet('world'))
`;

export const Graphql = createPreview({
  label: 'GraphQL (schema-aware)',
  render: () => (
    <EditorFrame key="graphql">
      <Editor language="graphql" schema={demoSchema} defaultValue={graphqlDoc} />
    </EditorFrame>
  ),
});

export const Json5 = createPreview({
  label: 'JSON5',
  render: () => (
    <EditorFrame key="json5">
      <Editor language="json5" defaultValue={json5Doc} />
    </EditorFrame>
  ),
});

const messyGraphql = `query Viewer { viewer { id name
  organizations(first: 3) { edges { node { id slug } } } } }
`;

const messyJson5 = `{ name: 'apiary', version: 1, languages: ['graphql', 'json5'], }
`;

const actionDocs = { graphql: messyGraphql, json5: messyJson5 } as const;

export const Actions = createPreview({
  label: 'Corner actions',
  controls: defineControls({
    language: { type: 'select', options: ['graphql', 'json5'], default: 'graphql' },
    prettify: { type: 'boolean', default: true },
    copy: { type: 'boolean', default: true },
  }),
  render: v => (
    <EditorFrame key={`actions-${v.language}`}>
      <Editor
        language={v.language}
        defaultValue={actionDocs[v.language]}
        actions={[
          ...(v.prettify ? ['prettify' as const] : []),
          ...(v.copy ? ['copy' as const] : []),
        ]}
      />
    </EditorFrame>
  ),
});

export const TypeScript = createPreview(() => (
  <EditorFrame key="typescript">
    <Editor language="typescript" defaultValue={typescriptDoc} />
  </EditorFrame>
));

export const JavaScript = createPreview(() => (
  <EditorFrame key="javascript">
    <Editor language="javascript" defaultValue={javascriptDoc} />
  </EditorFrame>
));

export const ReadOnly = createPreview({
  label: 'Read-only',
  render: () => (
    <EditorFrame key="readonly">
      <Editor language="typescript" defaultValue={typescriptDoc} readOnly />
    </EditorFrame>
  ),
});

export const Plain = createPreview({
  label: 'Plain (text only)',
  render: () => (
    <div key="plain" style={{ width: '100%' }}>
      <Editor language="graphql" defaultValue={graphqlDoc} readOnly plain height="auto" />
    </div>
  ),
});

export const PlainNumbered = createPreview({
  label: 'Plain with line numbers',
  render: () => (
    <div key="plain-numbered" style={{ width: '100%' }}>
      <Editor
        language="graphql"
        defaultValue={graphqlDoc}
        readOnly
        plain
        lineNumbers
        height="auto"
      />
    </div>
  ),
});

// --- Stress-testing the main-thread graphql-language-service paths ---
// cm6-graphql runs completion/lint on the main thread (no worker, unlike
// monaco-graphql), so these previews let you feel autocomplete, lint, hover,
// and schema-attach latency against a ~11,800-type schema.

// Near-empty query: put the caret inside the braces and Ctrl-Space to feel the
// completion list build against whichever schema is selected. Valid for both.
const stressSimpleDoc = `# Caret inside the braces, then Ctrl-Space to feel completion build.
query {

}
`;

// ~300 operations (~1,800 lines) to stress the document-size path: every doc
// change and caret move re-parses the whole document via getOperationFacts.
const stressLargeDoc = makeLargeDocument(300);

const stressSchemas = {
  baseline: graphiqlTestSchema,
  stress: performanceTestSchema,
} as const;

const stressDocs = {
  simple: stressSimpleDoc,
  large: stressLargeDoc,
} as const;

export const GraphqlStress = createPreview({
  label: 'GraphQL stress (large schema)',
  controls: {
    // Swapping schema on the live editor exercises the updateSchema attach path.
    schema: {
      type: 'select',
      options: ['baseline', 'stress'],
      default: 'stress',
    },
    document: {
      type: 'select',
      options: ['simple', 'large'],
      default: 'simple',
    },
  },
  // Key on the document only: switching schema keeps the editor mounted so the
  // swap goes through updateSchema (what we want to feel); switching document
  // remounts with fresh defaultValue.
  render: v => (
    <EditorFrame key={`stress-${v.document}`}>
      <Editor
        language="graphql"
        schema={stressSchemas[v.schema]}
        defaultValue={stressDocs[v.document]}
      />
    </EditorFrame>
  ),
});

export const GraphqlLargeDocument = createPreview({
  label: 'GraphQL large document (300 ops)',
  render: () => (
    <EditorFrame key="stress-largedoc">
      <Editor language="graphql" schema={performanceTestSchema} defaultValue={stressLargeDoc} />
    </EditorFrame>
  ),
});
