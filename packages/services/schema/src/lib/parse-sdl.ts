import { parse, type DocumentNode } from 'graphql';

/**
 * Parses SDL without location information. The schema service never reads node locations, and
 * for large schemas the `loc` and token objects more than double the size of the AST (e.g. 220 MB
 * instead of 75 MB for an 8 MB supergraph SDL), which pushes compositions past the worker's heap
 * limit (ERR_WORKER_OUT_OF_MEMORY). Syntax errors still report their position.
 */
export function parseSdl(sdl: string): DocumentNode {
  return parse(sdl, { noLocation: true });
}
