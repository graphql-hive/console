import { defineConfig } from 'react-foundry';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';

export default defineConfig({
  previews: 'src/**/*.preview.tsx',
  title: 'Honeycomb',
  // The app's foundry takes the default port and the Laboratory's takes 5174.
  port: 5175,
  nav: [
    {
      label: 'Foundations',
      children: [{ label: 'Colors' }, { label: 'Typography' }, { label: 'Scale' }],
    },
    { label: 'Layout', children: [{ label: 'Stack' }, { label: 'Row' }, { label: 'Grid' }] },
    {
      label: 'Primitives',
      children: [{ label: 'Button' }, { label: 'Icon' }, { label: 'Link' }, { label: 'Text' }],
    },
    {
      label: 'Labels',
      children: [{ label: 'Tag' }, { label: 'Status' }, { label: 'Count' }, { label: 'Kbd' }],
    },
    { label: 'Navigation', children: [{ label: 'Tabs' }] },
    { label: 'Surfaces', children: [{ label: 'Card' }, { label: 'Banner' }] },
    {
      label: 'Forms',
      children: [
        { label: 'Field' },
        { label: 'Input' },
        { label: 'Textarea' },
        { label: 'Checkbox' },
        { label: 'Toggle' },
        { label: 'SegmentedControl' },
      ],
    },
  ],
  theme: {
    colors: {
      light: { canvas: 'var(--hc-bg-canvas)' },
      dark: { canvas: 'var(--hc-bg-canvas)' },
    },
  },
  viteConfig: {
    plugins: [vanillaExtractPlugin()],
  },
});
