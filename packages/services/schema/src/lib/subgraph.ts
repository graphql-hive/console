import { print, type DocumentNode } from 'graphql';
import { minifySchema } from '@graphql-hive/core';
import { parseSdl } from './parse-sdl';

/**
 * A subgraph of a federated composition, held as SDL or as an AST: each is derived from the
 * other only when first read. Native composition reads the SDL only, so a subgraph that no step
 * changes is never parsed in JavaScript.
 */
export class Subgraph {
  #sdl: string | undefined;
  #typeDefs: DocumentNode | undefined;

  /** `raw` is minified, which also trims its descriptions, without building an AST. */
  constructor(
    readonly name: string,
    readonly url: string | undefined,
    raw: string,
  ) {
    this.#sdl = minifySchema(raw);
  }

  get sdl(): string {
    return (this.#sdl ??= print(this.#typeDefs!));
  }

  get typeDefs(): DocumentNode {
    return (this.#typeDefs ??= parseSdl(this.#sdl!));
  }

  /** Replaces the subgraph's AST; its SDL is printed from it when next read. */
  set typeDefs(typeDefs: DocumentNode) {
    this.#typeDefs = typeDefs;
    this.#sdl = undefined;
  }
}
