import { buildASTSchema, parse, print, type DocumentNode } from 'graphql';
import { composeServices } from '@theguild/federation-composition';
import type { ProjectType, Schema } from '../types';
import { stitch } from './stitch';

export type Composed = {
  /** The API clients see. Left out when the parts do not go together. */
  sdl?: string;
  /** Federation only: the schema a gateway runs on. */
  supergraph?: string;
  errors: readonly string[];
};

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Building it is the check: an unknown type or a field written twice throws.
const checked = (document: DocumentNode) => {
  buildASTSchema(document);
  return print(document);
};

/** Puts a project's schema together the way its project type does, with what went wrong if it can't. */
export function compose(type: ProjectType, schema: Schema): Composed {
  try {
    if ('sdl' in schema) {
      return { sdl: checked(parse(schema.sdl)), errors: [] };
    }
    if (type !== 'FEDERATION') {
      return { sdl: checked(stitch(schema.services)), errors: [] };
    }
    const result = composeServices(
      schema.services.map(service => ({ name: service.name, typeDefs: parse(service.sdl) })),
    );
    return result.errors
      ? { errors: result.errors.map(error => error.message) }
      : { sdl: result.publicSdl, supergraph: result.supergraphSdl, errors: [] };
  } catch (error) {
    return { errors: [messageOf(error)] };
  }
}
