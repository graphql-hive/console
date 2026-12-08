import type { CSSProperties } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { DocsEditor } from '../recipes';
import { ApiaryProvider } from '../state';
import { endpointFor, SCHEMAS } from './fixtures';

export const nav: NavPath = 'Layouts/Host Theming';

/** The accent has no single token: a fill, its ink, a line and the focus ring. */
const accent = (color: string, ink: string) =>
  ({
    '--hc-fill-primary': color,
    '--hc-on-primary': ink,
    '--hc-accent-line': color,
    '--hc-focus-ring': color,
  }) as CSSProperties;

const accentOnly = accent('oklch(60% 0.18 250)', 'white');

/**
 * `data-theme` scopes the whole dark theme to the wrapper, and the accent override still layers
 * on top. The host's own background and text read the same tokens.
 */
const scopedDark = {
  theme: 'dark',
  style: {
    ...accent('oklch(72% 0.17 150)', 'black'),
    background: 'var(--hc-bg-canvas)',
    color: 'var(--hc-text-primary)',
    padding: 12,
    borderRadius: 8,
  },
} as const;

const Instance = ({
  name,
  theme,
  style,
  caption,
}: {
  name: 'graphiql' | 'veterinary';
  theme?: 'dark';
  style: CSSProperties;
  caption: string;
}) => {
  const { schema, path } = SCHEMAS[name];

  return (
    <div data-theme={theme} style={{ flex: 1, minWidth: 0, ...style }}>
      <p style={{ fontSize: 12, marginBottom: 8 }}>{caption}</p>
      <ApiaryProvider schema={schema} endpoint={endpointFor(path)}>
        <DocsEditor height={360} />
      </ApiaryProvider>
    </div>
  );
};

export const ScopedTokens = createPreview({
  label: 'Two instances, themed by their wrappers',
  render: () => (
    <div style={{ display: 'flex', gap: 16, width: '100%' }}>
      <Instance
        name="graphiql"
        style={accentOnly}
        caption="Accent only. Neutrals follow the page theme."
      />
      <Instance
        name="veterinary"
        {...scopedDark}
        caption="A dark scope on whatever the page is using."
      />
    </div>
  ),
});
