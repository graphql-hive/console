import { graphql } from 'cm6-graphql';
import { json5 } from 'codemirror-json5';
import type { GraphQLSchema } from 'graphql';
import { javascript } from '@codemirror/lang-javascript';
import type { Extension } from '@codemirror/state';
import { graphqlHover } from './hover';
import type { EditorLanguage } from './types';

// Re-exported so the rest of the module never imports cm6-graphql directly —
// used to swap the schema on a live GraphQL editor without a full reconfigure.
export { updateSchema } from 'cm6-graphql';

/**
 * Declarative registry mapping each supported language to a factory that
 * produces its CodeMirror extension. Adding a language means adding a line
 * here — nothing else in the module needs to change.
 *
 * The GraphQL factory takes the schema so that, when provided, cm6-graphql
 * wires up schema-aware autocompletion and linting. cm6-graphql ships no hover,
 * so graphqlHover is added alongside it to show type descriptions on hover.
 */
const LANGUAGES: Record<EditorLanguage, (schema?: GraphQLSchema) => Extension> = {
  graphql: schema => [graphql(schema), graphqlHover()],
  json5: () => json5(),
  javascript: () => javascript(),
  typescript: () => javascript({ typescript: true }),
};

/**
 * Resolve the CodeMirror language extension for the given language, passing the
 * schema through to GraphQL when present. No language means plain text.
 */
export const languageExtension = (
  language: EditorLanguage | undefined,
  schema?: GraphQLSchema,
): Extension => (language ? LANGUAGES[language](schema) : []);
