import { defineConfig } from 'react-foundry';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';

export default defineConfig({
  previews: 'src/**/*.preview.tsx',
  title: 'Apiary',
  port: 5176,
  nav: [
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
  ],
  viteConfig: {
    plugins: [vanillaExtractPlugin()],
  },
});
