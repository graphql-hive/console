import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';

const file = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const spriteUrl = "new URL('./icons.svg', import.meta.url).href";

// Honeycomb's Icon finds its sprite through `import.meta.url`, which a classic script does not
// have. The page puts the sprite in its own HTML, so here the URL is empty and the file is
// written next to the bundle.
const inlineIconSprite = (): Plugin => {
  let replaced = false;
  return {
    name: 'apiary-inline-icon-sprite',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/foundations/icon/icon.tsx')) return;
      if (!code.includes(spriteUrl)) {
        this.error(`Icon no longer builds its sprite URL as ${spriteUrl}`);
      }
      replaced = true;
      return { code: code.replace(spriteUrl, "''"), map: null };
    },
    generateBundle() {
      if (!replaced) this.error('The bundle has no Icon to take the sprite URL out of');
      this.emitFile({
        type: 'asset',
        fileName: 'icons.svg',
        source: readFileSync(
          file('../honeycomb-primitives/src/components/foundations/icon/icons.svg'),
          'utf8',
        ),
      });
    },
  };
};

// The page offers Hive's themes only, so the other themes' styles stay out of the bundle.
const hiveThemesOnly = (): Plugin => {
  const empty = '\0apiary-no-theme';
  return {
    name: 'apiary-hive-themes-only',
    enforce: 'pre',
    resolveId(source, importer) {
      if (importer?.endsWith('/design-tokens/src/load-theme.ts') && source.endsWith('.css')) {
        return empty;
      }
    },
    load(id) {
      if (id === empty) return 'export {};';
    },
  };
};

// Lab as one script and one stylesheet, for a server to put in the page it serves:
// `pnpm build:standalone`, read by src/standalone/render-apiary-page.ts.
export default defineConfig({
  plugins: [inlineIconSprite(), hiveThemesOnly(), vanillaExtractPlugin()],
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  resolve: {
    dedupe: ['react', 'react-dom', 'graphql'],
    alias: [
      {
        find: 'prettier/plugins/typescript',
        replacement: file('./src/standalone/empty-prettier-plugin.ts'),
      },
    ],
  },
  build: {
    outDir: 'dist/standalone',
    emptyOutDir: true,
    rolldownOptions: {
      // Base UI marks its files 'use client', which means nothing in one script.
      onwarn: (warning, warn) => {
        if (warning.code !== 'MODULE_LEVEL_DIRECTIVE') warn(warning);
      },
    },
    lib: {
      entry: file('./src/standalone/index.ts'),
      formats: ['iife'],
      name: 'Apiary',
      fileName: () => 'apiary.js',
      cssFileName: 'apiary',
    },
  },
});
