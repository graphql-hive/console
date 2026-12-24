import { Kind, parse, print, type DefinitionNode, type DocumentNode } from 'graphql';
import type { Service } from '../types';

/**
 * The one API a stitching project's services make: every type once, and a type more than one
 * service has (the roots) with the fields of each.
 */
export function stitch(services: readonly Service[]): DocumentNode {
  const byName = new Map<string, DefinitionNode>();
  for (const definition of services.flatMap(service => parse(service.sdl).definitions)) {
    const name = 'name' in definition && definition.name ? definition.name.value : '';
    const held = byName.get(name);
    if (
      held?.kind === Kind.OBJECT_TYPE_DEFINITION &&
      definition.kind === Kind.OBJECT_TYPE_DEFINITION
    ) {
      byName.set(name, {
        ...held,
        fields: [...(held.fields ?? []), ...(definition.fields ?? [])],
      });
    } else {
      byName.set(name, definition);
    }
  }
  return { kind: Kind.DOCUMENT, definitions: [...byName.values()] };
}

export const stitchedSdl = (services: readonly Service[]) => print(stitch(services));
