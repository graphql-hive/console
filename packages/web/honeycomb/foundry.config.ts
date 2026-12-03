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
      children: [{ label: 'Colors' }, { label: 'Typography' }, { label: 'Layout' }],
    },
    { label: 'Primitives', children: [{ label: 'Icon' }, { label: 'Text' }] },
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
