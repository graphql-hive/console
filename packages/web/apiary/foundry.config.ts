import { defineConfig } from 'react-foundry';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';

export default defineConfig({
  previews: 'src/**/*.preview.tsx',
  title: 'Apiary',
  port: 5176,
  nav: [
    {
      label: 'Layouts',
      children: [
        { label: 'Full IDE' },
        { label: 'Explorer + Editor' },
        { label: 'Embedded Playground' },
        { label: 'Docs Page' },
        { label: 'Split Instance' },
        { label: 'Side by Side' },
        { label: 'Tutorial Steps' },
        { label: 'IDE in a Drawer' },
        { label: 'Schema Reference' },
        { label: 'Custom Brick' },
        { label: 'Custom Result View' },
        { label: 'Narrow' },
        { label: 'Host Theming' },
      ],
    },
    {
      label: 'Recipes',
      children: [{ label: 'Docs Editor' }, { label: 'Run Button' }],
    },
    {
      label: 'Bricks',
      children: [
        { label: 'Connection Bar' },
        { label: 'Editor' },
        { label: 'Editor Group' },
        { label: 'Headers Editor' },
        { label: 'JSON Editor' },
        { label: 'Schema Tree' },
        { label: 'Schema Tree Settings' },
        { label: 'SDL Diff' },
        { label: 'SDL Editor' },
        { label: 'SDL Viewer' },
        { label: 'Variables Editor' },
      ],
    },
    {
      label: 'Panes',
      children: [{ label: 'Document Header' }, { label: 'Response Header' }],
    },
    {
      label: 'Primitives',
      children: [
        { label: 'App Navigation Item' },
        { label: 'Button' },
        { label: 'Icon' },
        { label: 'Icon Button' },
        { label: 'Icon Button Group' },
        { label: 'Input' },
        { label: 'Kbd' },
        { label: 'Pill' },
        { label: 'Popover' },
        { label: 'Resizer' },
        { label: 'Run Control' },
        { label: 'Separator' },
        { label: 'Tabs' },
        { label: 'Tooltip' },
      ],
    },
    {
      label: 'Chrome',
      children: [{ label: 'App Navigation' }, { label: 'Editor Group Tabs' }],
    },
  ],
  viteConfig: {
    plugins: [vanillaExtractPlugin()],
  },
});
