import type { Client, Operation, ProjectType, Schema } from '../types';

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * A short schema for a project the tour passes by: one thing, looked up and listed. `thing` is its
 * name in camel case, such as `cart` or `loyaltyAccount`.
 */
export function smallSchema(
  type: ProjectType,
  thing: string,
  fields: readonly string[],
): { schema: Schema; operations: Operation[]; clients: Client[] } {
  const name = capital(thing);
  const key = type === 'FEDERATION' ? ' @key(fields: "id")' : '';
  const link =
    type === 'FEDERATION'
      ? 'extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])\n\n'
      : '';
  const sdl = `${link}type ${name}${key} {
  id: ID!
${fields.map(field => `  ${field}`).join('\n')}
}

type Query {
  ${thing}(id: ID!): ${name}
  ${thing}s(first: Int = 20): [${name}!]!
}
`;
  const scalars = fields
    .filter(field => /: (ID|String|Int|Float|Boolean)!?$/.test(field))
    .map(field => field.split(':')[0]!);
  const selection = ['id', ...scalars].join(' ');

  return {
    schema: type === 'SINGLE' ? { sdl } : { services: [{ name: `${thing.toLowerCase()}s`, sdl }] },
    operations: [
      {
        name: thing,
        document: `query ${thing}($id: ID!) { ${thing}(id: $id) { ${selection} } }`,
      },
      {
        name: `${thing}List`,
        document: `query ${thing}List($first: Int) { ${thing}s(first: $first) { ${selection} } }`,
      },
    ],
    clients: [{ name: 'back-office', versions: ['2.0.3'] }],
  };
}
