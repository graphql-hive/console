import {
  buildASTSchema,
  concatAST,
  DocumentNode,
  GraphQLSchema,
  Kind,
  parse,
  validateSchema,
} from 'graphql';
import { validateSDL } from 'graphql/validation/validate.js';
import { stitchSchemas } from '@graphql-tools/stitch';
import { stitchingDirectives } from '@graphql-tools/stitching-directives';
import { printSchemaWithDirectives } from '@graphql-tools/utils';
import { errorWithSource, toValidationError } from '../lib/errors';
import { trimDescriptions } from '../lib/trim-descriptions';
import type { ComposeAndValidateInput } from '../types';
import type { CompositionErrorType } from './shared';

const { allStitchingDirectivesTypeDefs, stitchingDirectivesValidator } = stitchingDirectives();
const parsedStitchingDirectives = parse(allStitchingDirectivesTypeDefs, { noLocation: true });
const stitchingDirectivesNames = extractDirectiveNames(parsedStitchingDirectives);

function extractDirectiveNames(doc: DocumentNode) {
  const directives: string[] = [];

  for (const definition of doc.definitions) {
    if (definition.kind === Kind.DIRECTIVE_DEFINITION) {
      directives.push(definition.name.value);
    }
  }

  return directives;
}

function definesStitchingDirective(doc: DocumentNode) {
  return extractDirectiveNames(doc).some(name => stitchingDirectivesNames.includes(name));
}

function validateStitchedSchema(doc: DocumentNode) {
  const definesItsOwnStitchingDirectives = definesStitchingDirective(doc);
  const fullDoc = definesItsOwnStitchingDirectives
    ? doc
    : concatAST([parsedStitchingDirectives, doc]);
  const errors = validateSDL(fullDoc).map(errorWithSource('graphql'));

  // If the schema defines its own stitching directives,
  // it means we can't be sure that it follows the official spec.
  if (definesItsOwnStitchingDirectives) {
    return errors;
  }

  try {
    stitchingDirectivesValidator(
      buildASTSchema(fullDoc, {
        assumeValid: true,
        assumeValidSDL: true,
      }),
    );
  } catch (error) {
    errors.push(toValidationError(error, 'composition'));
  }

  return errors;
}

export type ComposeStitchingArgs = {
  schemas: ComposeAndValidateInput;
};

export async function composeStitching(args: ComposeStitchingArgs) {
  const errors: Array<CompositionErrorType> = [];
  let subschemas: GraphQLSchema[] = [];
  for (const schema of args.schemas) {
    // parse inside a loop instead of using map to avoid holding on to the parsed schema
    // in memory. This matters for large schemas.
    const parsed = parse(schema.raw, { noLocation: true });
    const stitchedErrors = validateStitchedSchema(parsed);
    if (stitchedErrors.length) {
      errors.push(...stitchedErrors);
      subschemas = []; // no need to store subschemas if there are errors. It wont be used.
    } else if (!errors.length) {
      subschemas.push(
        buildASTSchema(trimDescriptions(parsed), {
          assumeValid: true,
          assumeValidSDL: true,
        }),
      );
    }
  }

  let stitchedSchema: GraphQLSchema | null = null;
  let sdl: string | null = null;

  if (errors.length === 0) {
    try {
      stitchedSchema = stitchSchemas({
        subschemas,
      });
      sdl = printSchemaWithDirectives(stitchedSchema);
    } catch (error) {
      errors.push(toValidationError(error, 'composition'));
    }
  }

  if (stitchedSchema) {
    errors.push(
      ...validateSchema(stitchedSchema).map(error => ({
        message: error.message,
        source: 'graphql' as const,
      })),
    );
  }

  return {
    errors,
    sdl: errors.length ? null : sdl,
    supergraph: null,
    contracts: null,
    tags: null,
    schemaMetadata: null,
    metadataAttributes: null,
  };
}
