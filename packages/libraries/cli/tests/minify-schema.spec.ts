import { parse, print, stripIgnoredCharacters, visit, type ASTNode } from 'graphql';
import { minifySchema } from '../src/helpers/minify-schema';

/** old implementation */
function minifyWithAST(sdl: string) {
  const trim = (node: ASTNode) =>
    'description' in node && node.description
      ? { ...node, description: { ...node.description, value: node.description.value.trim() } }
      : undefined;
  const doc = visit(parse(sdl, { noLocation: true }), {
    enter: node => trim(node),
  });
  return stripIgnoredCharacters(print(doc));
}

/** Compare documents rather than text: equal documents may spell a string differently. */
function normalize(sdl: string) {
  return print(parse(sdl, { noLocation: true }));
}

function expectSameAsAST(sdl: string) {
  expect(normalize(minifySchema(sdl))).toEqual(normalize(minifyWithAST(sdl)));
}

describe('minifySchema', () => {
  test('trims the description of every kind of definition', () => {
    const sdl = `
      "  schema  "
      schema {
        query: Query
      }
      "  Query  "
      type Query {
        "  field  "
        field("  argument  " arg: Int): String
      }
      """
      Node
      """
      interface Node {
        "  id  "
        id: ID!
      }
      "  Result  "
      union Result = Query
      "  Color  "
      enum Color {
        "  RED  "
        RED
      }
      "  Filter  "
      input Filter {
        "  inputField  "
        inputField: String
      }
      "  Date  "
      scalar Date
      "  directive  "
      directive @tag("  name  " name: String) on FIELD_DEFINITION
    `;

    expect(minifySchema(sdl)).toEqual(
      `"schema" schema{query:Query}"Query" type Query{"field" field("argument" arg:Int):String}"""Node""" interface Node{"id" id:ID!}"Result" union Result=Query "Color" enum Color{"RED" RED}"Filter" input Filter{"inputField" inputField:String}"Date" scalar Date "directive" directive@tag("name" name:String)on FIELD_DEFINITION`,
    );
    expectSameAsAST(sdl);
  });

  test('keeps string values that are not descriptions', () => {
    const sdl = `
      directive @meta(
        value: String
        list: [String]
        obj: In
      ) repeatable on FIELD_DEFINITION | OBJECT
      input In {
        k: String
        nested: [In]
      }

      "  Query  "
      type Query @meta(value: "  on type  ") {
        "  field  "
        field(
          "  arg  "
          arg: String = "  default  "
          list: [String] = ["  a  ", " b "]
          obj: In = { k: "  k  ", nested: [{ k: " deep " }] }
        ): [String]
          @deprecated(reason: "  reason  ")
          @meta(
            value: """  block value  """
            list: ["  a  ", " b "]
            obj: { k: "  v  " }
          )
        "  after list type  "
        other: [[String!]!]!
      }
    `;

    const minified = minifySchema(sdl);
    for (const value of [
      '"  on type  "',
      '"  default  "',
      '["  a  " " b "]',
      '{k:"  k  " nested:[{k:" deep "}]}',
      '"  reason  "',
      '"""  block value  """',
      '{k:"  v  "}',
    ]) {
      expect(minified).toContain(value);
    }
    expect(minified).toContain('"after list type" other');
    expectSameAsAST(sdl);
  });

  test('re-escapes trimmed strings and block strings', () => {
    expectSameAsAST(`
      "  quote \\" backslash \\\\ unicode \\u00e9 emoji 🎉 tab\\t  "
      type A { a: String }
      " \\n  escaped whitespace at the ends \\t "
      type B { b: String }
      """
        a block with \\""" triple quotes and a trailing quote"
      """
      type C { c: String }
      """
        line one
          indented line two
      """
      type D { d: String }
      """   \\   """
      type E { e: String }
    `);
  });

  test('handles extensions, comments and commas like stripIgnoredCharacters', () => {
    const sdl = `
      # a comment
      extend schema
        @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key", "@shareable"])
      "  T  "
      type T @key(fields: "id") @key(fields: "a { b }") {
        id: ID!
        a: A
      } # trailing comment
      extend type T {
        "  ext  "
        ext: String
      }
      type A {
        b: Int
      }
    `;

    expectSameAsAST(sdl);
    expect(minifySchema(sdl)).not.toContain('#');
  });

  test('keeps the string style of descriptions', () => {
    expect(minifySchema('"""  A query.  """ type Query { field: String }')).toEqual(
      '"""A query.""" type Query{field:String}',
    );
    expect(minifySchema('"  A query.  " type Query { field: String }')).toEqual(
      '"A query." type Query{field:String}',
    );
  });

  test('is a no-op for descriptions without surrounding whitespace', () => {
    const sdl = '"Query" type Query { "field" field(arg: String = "x"): String }';
    expect(minifySchema(sdl)).toEqual(stripIgnoredCharacters(sdl));
  });

  test('throws on invalid SDL like stripIgnoredCharacters', () => {
    expect(() => minifySchema('type Query { "unterminated }')).toThrow(/Syntax Error/);
  });
});
