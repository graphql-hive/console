import { defineConfig } from 'react-foundry';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';

export default defineConfig({
  previews: 'src/**/*.preview.tsx',
  title: 'Apiary',
  port: 5176,
  nav: [
    { label: 'Provider' },
    {
      label: 'Bricks',
      children: [
        { label: 'Document Group' },
        { label: 'Editor' },
        { label: 'Env Variables Editor' },
        { label: 'Extensions Editor' },
        { label: 'Field Search' },
        { label: 'Headers Editor' },
        { label: 'JSON Editor' },
        { label: 'Lab' },
        { label: 'Preflight Editor' },
        { label: 'Runner' },
        { label: 'Schema Tree' },
        { label: 'Schema Tree Settings' },
        { label: 'SDL Diff' },
        { label: 'SDL Editor' },
        { label: 'SDL Viewer' },
        { label: 'Variables Editor' },
        { label: 'Variables Form' },
        { label: 'Workspace' },
      ],
    },
    {
      label: 'Panes',
      children: [
        { label: 'Document Pane', children: [{ label: 'Inline Fields View' }] },
        { label: 'Response Pane' },
      ],
    },
    {
      label: 'Primitives',
      children: [{ label: 'Resizer' }],
    },
  ],
  viteConfig: {
    plugins: [vanillaExtractPlugin()],
  },
});
