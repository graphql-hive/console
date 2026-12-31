import type { Plugin } from 'prettier';
import type { EditorLanguage } from './codemirror/types';

/** The buttons an editor can show in its bottom right corner. */
export type EditorAction = 'prettify' | 'copy';

export const editorActions: readonly EditorAction[] = ['prettify', 'copy'];

/** Rewrites text in a tidy layout, comments kept, or rejects when it does not parse. */
export type EditorFormat = (text: string) => Promise<string>;

type PrettierParser = 'graphql' | 'json' | 'json5' | 'babel' | 'typescript';

// Each language loads its plugins on its first Prettify, so editors that never format pay nothing.
const pluginsFor = {
  graphql: () => [import('prettier/plugins/graphql')],
  json: () => [import('prettier/plugins/babel'), import('prettier/plugins/estree')],
  json5: () => [import('prettier/plugins/babel'), import('prettier/plugins/estree')],
  babel: () => [import('prettier/plugins/babel'), import('prettier/plugins/estree')],
  typescript: () => [import('prettier/plugins/typescript'), import('prettier/plugins/estree')],
} satisfies Record<PrettierParser, () => Promise<{ default: Plugin }>[]>;

const prettierFormat = (parser: PrettierParser): EditorFormat => {
  let loaded: Promise<[typeof import('prettier/standalone'), ...{ default: Plugin }[]]> | undefined;
  return async text => {
    loaded ??= Promise.all([import('prettier/standalone'), ...pluginsFor[parser]()]);
    const [{ format }, ...plugins] = await loaded;
    return format(text, { parser, plugins: plugins.map(plugin => plugin.default) });
  };
};

export const formatGraphql = prettierFormat('graphql');
export const formatJson = prettierFormat('json');
export const formatJson5 = prettierFormat('json5');
export const formatJavascript = prettierFormat('babel');
export const formatTypescript = prettierFormat('typescript');

/** The formatter for a language, if it has one. */
export const formatterFor = (language: EditorLanguage | undefined): EditorFormat | undefined => {
  switch (language) {
    case 'graphql':
      return formatGraphql;
    case 'json5':
      return formatJson5;
    case 'javascript':
      return formatJavascript;
    case 'typescript':
      return formatTypescript;
    default:
      return undefined;
  }
};
