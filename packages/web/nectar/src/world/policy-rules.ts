export type PolicyRuleDefinition = {
  name: string;
  description: string;
  recommended: boolean;
  url?: string;
  /** The JSON schema of the rule's options. */
  schema: object | null;
};

/**
 * The lint rules a schema policy can turn on, as the policy service lists them
 * (`availableRules` in `packages/services/policy/src/api.ts`). Copied whole; `parity.spec.ts` fails
 * when it falls behind.
 */
export const policyRules: readonly PolicyRuleDefinition[] = [
  {
    name: 'alphabetize',
    description:
      'Enforce arrange in alphabetical order for type fields, enum values, input object fields, operation selections and more.',
    recommended: false,
    url: 'https://the-guild.dev/graphql/eslint/rules/alphabetize',
    schema: {
      type: 'array',
      minItems: 1,
      maxItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        minProperties: 1,
        properties: {
          fields: {
            type: 'array',
            uniqueItems: true,
            minItems: 1,
            items: {
              enum: [
                'ObjectTypeDefinition',
                'InterfaceTypeDefinition',
                'InputObjectTypeDefinition',
              ],
            },
            description: 'Fields of `type`, `interface`, and `input`.',
          },
          values: {
            type: 'array',
            uniqueItems: true,
            minItems: 1,
            items: {
              enum: ['EnumTypeDefinition'],
            },
            description: 'Values of `enum`.',
          },
          arguments: {
            type: 'array',
            uniqueItems: true,
            minItems: 1,
            items: {
              enum: ['FieldDefinition', 'Field', 'DirectiveDefinition', 'Directive'],
            },
            description: 'Arguments of fields and directives.',
          },
          definitions: {
            type: 'boolean',
            description:
              'Definitions \u2013 `type`, `interface`, `enum`, `scalar`, `input`, `union` and `directive`.',
            default: false,
          },
          groups: {
            type: 'array',
            uniqueItems: true,
            minItems: 2,
            items: {
              type: 'string',
            },
            description:
              "Custom order group. Example: `['id', '*', 'createdAt', 'updatedAt']` where `*` says for everything else.",
          },
        },
      },
    },
  },
  {
    name: 'description-style',
    description: 'Require all comments to follow the same style (either block or inline).',
    recommended: true,
    url: 'https://the-guild.dev/graphql/eslint/rules/description-style',
    schema: {
      type: 'array',
      maxItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        minProperties: 1,
        properties: {
          style: {
            enum: ['block', 'inline'],
            default: 'block',
          },
        },
      },
    },
  },
  {
    name: 'input-name',
    description:
      'Require mutation argument to be always called "input" and input type to be called Mutation name + "Input".\nUsing the same name for all input parameters will make your schemas easier to consume and more predictable. Using the same name as mutation for InputType will make it easier to find mutations that InputType belongs to.',
    recommended: false,
    url: 'https://the-guild.dev/graphql/eslint/rules/input-name',
    schema: {
      type: 'array',
      maxItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          checkInputType: {
            type: 'boolean',
            default: false,
            description:
              'Check that the input type name follows the convention \\<mutationName>Input',
          },
          caseSensitiveInputType: {
            type: 'boolean',
            default: true,
            description: 'Allow for case discrepancies in the input type name',
          },
          checkQueries: {
            type: 'boolean',
            default: false,
            description: 'Apply the rule to Queries',
          },
          checkMutations: {
            type: 'boolean',
            default: true,
            description: 'Apply the rule to Mutations',
          },
        },
      },
    },
  },
  {
    name: 'naming-convention',
    description: 'Require names to follow specified conventions.',
    recommended: true,
    url: 'https://the-guild.dev/graphql/eslint/rules/naming-convention',
    schema: {
      type: 'array',
      maxItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          types: {
            oneOf: [
              {
                type: 'object',
                additionalProperties: false,
                properties: {
                  style: {
                    enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  },
                  prefix: {
                    type: 'string',
                  },
                  suffix: {
                    type: 'string',
                  },
                  forbiddenPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  forbiddenSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  ignorePattern: {
                    type: 'string',
                    description: 'Option to skip validation of some words, e.g. acronyms',
                  },
                },
              },
              {
                enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
              },
            ],
            description:
              'Includes:\n- `ObjectTypeDefinition`\n- `InterfaceTypeDefinition`\n- `EnumTypeDefinition`\n- `ScalarTypeDefinition`\n- `InputObjectTypeDefinition`\n- `UnionTypeDefinition`',
          },
          Argument: {
            oneOf: [
              {
                type: 'object',
                additionalProperties: false,
                properties: {
                  style: {
                    enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  },
                  prefix: {
                    type: 'string',
                  },
                  suffix: {
                    type: 'string',
                  },
                  forbiddenPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  forbiddenSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  ignorePattern: {
                    type: 'string',
                    description: 'Option to skip validation of some words, e.g. acronyms',
                  },
                },
              },
              {
                enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
              },
            ],
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#Argument).',
          },
          DirectiveDefinition: {
            oneOf: [
              {
                type: 'object',
                additionalProperties: false,
                properties: {
                  style: {
                    enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  },
                  prefix: {
                    type: 'string',
                  },
                  suffix: {
                    type: 'string',
                  },
                  forbiddenPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  forbiddenSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  ignorePattern: {
                    type: 'string',
                    description: 'Option to skip validation of some words, e.g. acronyms',
                  },
                },
              },
              {
                enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
              },
            ],
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#DirectiveDefinition).',
          },
          EnumTypeDefinition: {
            oneOf: [
              {
                type: 'object',
                additionalProperties: false,
                properties: {
                  style: {
                    enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  },
                  prefix: {
                    type: 'string',
                  },
                  suffix: {
                    type: 'string',
                  },
                  forbiddenPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  forbiddenSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  ignorePattern: {
                    type: 'string',
                    description: 'Option to skip validation of some words, e.g. acronyms',
                  },
                },
              },
              {
                enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
              },
            ],
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#EnumTypeDefinition).',
          },
          EnumValueDefinition: {
            oneOf: [
              {
                type: 'object',
                additionalProperties: false,
                properties: {
                  style: {
                    enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  },
                  prefix: {
                    type: 'string',
                  },
                  suffix: {
                    type: 'string',
                  },
                  forbiddenPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  forbiddenSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  ignorePattern: {
                    type: 'string',
                    description: 'Option to skip validation of some words, e.g. acronyms',
                  },
                },
              },
              {
                enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
              },
            ],
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#EnumValueDefinition).',
          },
          FieldDefinition: {
            oneOf: [
              {
                type: 'object',
                additionalProperties: false,
                properties: {
                  style: {
                    enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  },
                  prefix: {
                    type: 'string',
                  },
                  suffix: {
                    type: 'string',
                  },
                  forbiddenPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  forbiddenSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  ignorePattern: {
                    type: 'string',
                    description: 'Option to skip validation of some words, e.g. acronyms',
                  },
                },
              },
              {
                enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
              },
            ],
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#FieldDefinition).',
          },
          FragmentDefinition: {
            oneOf: [
              {
                type: 'object',
                additionalProperties: false,
                properties: {
                  style: {
                    enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  },
                  prefix: {
                    type: 'string',
                  },
                  suffix: {
                    type: 'string',
                  },
                  forbiddenPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  forbiddenSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  ignorePattern: {
                    type: 'string',
                    description: 'Option to skip validation of some words, e.g. acronyms',
                  },
                },
              },
              {
                enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
              },
            ],
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#FragmentDefinition).',
          },
          InputObjectTypeDefinition: {
            oneOf: [
              {
                type: 'object',
                additionalProperties: false,
                properties: {
                  style: {
                    enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  },
                  prefix: {
                    type: 'string',
                  },
                  suffix: {
                    type: 'string',
                  },
                  forbiddenPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  forbiddenSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  ignorePattern: {
                    type: 'string',
                    description: 'Option to skip validation of some words, e.g. acronyms',
                  },
                },
              },
              {
                enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
              },
            ],
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#InputObjectTypeDefinition).',
          },
          InputValueDefinition: {
            oneOf: [
              {
                type: 'object',
                additionalProperties: false,
                properties: {
                  style: {
                    enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  },
                  prefix: {
                    type: 'string',
                  },
                  suffix: {
                    type: 'string',
                  },
                  forbiddenPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  forbiddenSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  ignorePattern: {
                    type: 'string',
                    description: 'Option to skip validation of some words, e.g. acronyms',
                  },
                },
              },
              {
                enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
              },
            ],
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#InputValueDefinition).',
          },
          InterfaceTypeDefinition: {
            oneOf: [
              {
                type: 'object',
                additionalProperties: false,
                properties: {
                  style: {
                    enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  },
                  prefix: {
                    type: 'string',
                  },
                  suffix: {
                    type: 'string',
                  },
                  forbiddenPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  forbiddenSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  ignorePattern: {
                    type: 'string',
                    description: 'Option to skip validation of some words, e.g. acronyms',
                  },
                },
              },
              {
                enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
              },
            ],
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#InterfaceTypeDefinition).',
          },
          ObjectTypeDefinition: {
            oneOf: [
              {
                type: 'object',
                additionalProperties: false,
                properties: {
                  style: {
                    enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  },
                  prefix: {
                    type: 'string',
                  },
                  suffix: {
                    type: 'string',
                  },
                  forbiddenPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  forbiddenSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  ignorePattern: {
                    type: 'string',
                    description: 'Option to skip validation of some words, e.g. acronyms',
                  },
                },
              },
              {
                enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
              },
            ],
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#ObjectTypeDefinition).',
          },
          ScalarTypeDefinition: {
            oneOf: [
              {
                type: 'object',
                additionalProperties: false,
                properties: {
                  style: {
                    enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  },
                  prefix: {
                    type: 'string',
                  },
                  suffix: {
                    type: 'string',
                  },
                  forbiddenPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  forbiddenSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  ignorePattern: {
                    type: 'string',
                    description: 'Option to skip validation of some words, e.g. acronyms',
                  },
                },
              },
              {
                enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
              },
            ],
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#ScalarTypeDefinition).',
          },
          UnionTypeDefinition: {
            oneOf: [
              {
                type: 'object',
                additionalProperties: false,
                properties: {
                  style: {
                    enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  },
                  prefix: {
                    type: 'string',
                  },
                  suffix: {
                    type: 'string',
                  },
                  forbiddenPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  forbiddenSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredPrefixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  requiredSuffixes: {
                    type: 'array',
                    uniqueItems: true,
                    minItems: 1,
                    items: {
                      type: 'string',
                    },
                  },
                  ignorePattern: {
                    type: 'string',
                    description: 'Option to skip validation of some words, e.g. acronyms',
                  },
                },
              },
              {
                enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
              },
            ],
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#UnionTypeDefinition).',
          },
          allowLeadingUnderscore: {
            type: 'boolean',
            default: false,
          },
          allowTrailingUnderscore: {
            type: 'boolean',
            default: false,
          },
        },
        patternProperties: {
          '^(Argument|DirectiveDefinition|EnumTypeDefinition|EnumValueDefinition|FieldDefinition|InputObjectTypeDefinition|InputValueDefinition|InterfaceTypeDefinition|ObjectTypeDefinition|ScalarTypeDefinition|UnionTypeDefinition)(.+)?$':
            {
              oneOf: [
                {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    style: {
                      enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                    },
                    prefix: {
                      type: 'string',
                    },
                    suffix: {
                      type: 'string',
                    },
                    forbiddenPrefixes: {
                      type: 'array',
                      uniqueItems: true,
                      minItems: 1,
                      items: {
                        type: 'string',
                      },
                    },
                    forbiddenSuffixes: {
                      type: 'array',
                      uniqueItems: true,
                      minItems: 1,
                      items: {
                        type: 'string',
                      },
                    },
                    requiredPrefixes: {
                      type: 'array',
                      uniqueItems: true,
                      minItems: 1,
                      items: {
                        type: 'string',
                      },
                    },
                    requiredSuffixes: {
                      type: 'array',
                      uniqueItems: true,
                      minItems: 1,
                      items: {
                        type: 'string',
                      },
                    },
                    ignorePattern: {
                      type: 'string',
                      description: 'Option to skip validation of some words, e.g. acronyms',
                    },
                  },
                },
                {
                  enum: ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'],
                  description: 'One of: `camelCase`, `PascalCase`, `snake_case`, `UPPER_CASE`',
                },
              ],
            },
        },
        description:
          "> It's possible to use a [`selector`](https://eslint.org/docs/developer-guide/selectors) that starts with allowed `ASTNode` names which are described below.\n>\n> Paste or drop code into the editor in [ASTExplorer](https://astexplorer.net) and inspect the generated AST to compose your selector.\n>\n> Example: pattern property `FieldDefinition[parent.name.value=Query]` will match only fields for type `Query`.",
      },
    },
  },
  {
    name: 'no-case-insensitive-enum-values-duplicates',
    description: 'Disallow case-insensitive enum values duplicates.',
    recommended: true,
    url: 'https://the-guild.dev/graphql/eslint/rules/no-case-insensitive-enum-values-duplicates',
    schema: null,
  },
  {
    name: 'no-hashtag-description',
    description:
      'Requires to use `"""` or `"` for adding a GraphQL description instead of `#`.\nAllows to use hashtag for comments, as long as it\'s not attached to an AST definition.',
    recommended: true,
    url: 'https://the-guild.dev/graphql/eslint/rules/no-hashtag-description',
    schema: null,
  },
  {
    name: 'no-root-type',
    description: 'Disallow using root types `mutation` and/or `subscription`.',
    recommended: false,
    url: 'https://the-guild.dev/graphql/eslint/rules/no-root-type',
    schema: {
      type: 'array',
      minItems: 1,
      maxItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['disallow'],
        properties: {
          disallow: {
            type: 'array',
            uniqueItems: true,
            minItems: 1,
            items: {
              enum: ['mutation', 'subscription'],
            },
          },
        },
      },
    },
  },
  {
    name: 'no-scalar-result-type-on-mutation',
    description: 'Avoid scalar result type on mutation type to make sure to return a valid state.',
    recommended: false,
    url: 'https://the-guild.dev/graphql/eslint/rules/no-scalar-result-type-on-mutation',
    schema: null,
  },
  {
    name: 'no-typename-prefix',
    description:
      'Enforces users to avoid using the type name in a field name while defining your schema.',
    recommended: true,
    url: 'https://the-guild.dev/graphql/eslint/rules/no-typename-prefix',
    schema: null,
  },
  {
    name: 'no-unreachable-types',
    description: 'Requires all types to be reachable at some level by root level fields.',
    recommended: true,
    url: 'https://the-guild.dev/graphql/eslint/rules/no-unreachable-types',
    schema: null,
  },
  {
    name: 'relay-arguments',
    description:
      'Set of rules to follow Relay specification for Arguments.\n\n- A field that returns a Connection type must include forward pagination arguments (`first` and `after`), backward pagination arguments (`last` and `before`), or both\n\nForward pagination arguments\n\n- `first` takes a non-negative integer\n- `after` takes the Cursor type\n\nBackward pagination arguments\n\n- `last` takes a non-negative integer\n- `before` takes the Cursor type',
    recommended: false,
    url: 'https://the-guild.dev/graphql/eslint/rules/relay-arguments',
    schema: {
      type: 'array',
      maxItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        minProperties: 1,
        properties: {
          includeBoth: {
            type: 'boolean',
            default: true,
            description: 'Enforce including both forward and backward pagination arguments',
          },
        },
      },
    },
  },
  {
    name: 'relay-connection-types',
    description:
      'Set of rules to follow Relay specification for Connection types.\n\n- Any type whose name ends in "Connection" is considered by spec to be a `Connection type`\n- Connection type must be an Object type\n- Connection type must contain a field `edges` that return a list type that wraps an edge type\n- Connection type must contain a field `pageInfo` that return a non-null `PageInfo` Object type',
    recommended: false,
    url: 'https://the-guild.dev/graphql/eslint/rules/relay-connection-types',
    schema: null,
  },
  {
    name: 'relay-edge-types',
    description:
      'Set of rules to follow Relay specification for Edge types.\n\n- A type that is returned in list form by a connection type\'s `edges` field is considered by this spec to be an Edge type\n- Edge type must be an Object type\n- Edge type must contain a field `node` that return either Scalar, Enum, Object, Interface, Union, or a non-null wrapper around one of those types. Notably, this field cannot return a list\n- Edge type must contain a field `cursor` that return either String, Scalar, or a non-null wrapper around one of those types\n- Edge type name must end in "Edge" _(optional)_\n- Edge type\'s field `node` must implement `Node` interface _(optional)_\n- A list type should only wrap an edge type _(optional)_',
    recommended: false,
    url: 'https://the-guild.dev/graphql/eslint/rules/relay-edge-types',
    schema: {
      type: 'array',
      maxItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        minProperties: 1,
        properties: {
          withEdgeSuffix: {
            type: 'boolean',
            default: true,
            description: 'Edge type name must end in "Edge".',
          },
          shouldImplementNode: {
            type: 'boolean',
            default: true,
            description: "Edge type's field `node` must implement `Node` interface.",
          },
          listTypeCanWrapOnlyEdgeType: {
            type: 'boolean',
            default: true,
            description: 'A list type should only wrap an edge type.',
          },
        },
      },
    },
  },
  {
    name: 'relay-page-info',
    description:
      'Set of rules to follow Relay specification for `PageInfo` object.\n\n- `PageInfo` must be an Object type\n- `PageInfo` must contain fields `hasPreviousPage` and `hasNextPage`, that return non-null Boolean\n- `PageInfo` must contain fields `startCursor` and `endCursor`, that return either String or Scalar, which can be null if there are no results',
    recommended: false,
    url: 'https://the-guild.dev/graphql/eslint/rules/relay-page-info',
    schema: null,
  },
  {
    name: 'require-deprecation-date',
    description:
      'Require deletion date on `@deprecated` directive. Suggest removing deprecated things after deprecated date.',
    recommended: false,
    url: 'https://the-guild.dev/graphql/eslint/rules/require-deprecation-date',
    schema: {
      type: 'array',
      maxItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          argumentName: {
            type: 'string',
          },
        },
      },
    },
  },
  {
    name: 'require-deprecation-reason',
    description: 'Require all deprecation directives to specify a reason.',
    recommended: true,
    url: 'https://the-guild.dev/graphql/eslint/rules/require-deprecation-reason',
    schema: null,
  },
  {
    name: 'require-description',
    description: 'Enforce descriptions in type definitions and operations.',
    recommended: true,
    url: 'https://the-guild.dev/graphql/eslint/rules/require-description',
    schema: {
      type: 'array',
      minItems: 1,
      maxItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        minProperties: 1,
        properties: {
          types: {
            type: 'boolean',
            description:
              'Includes:\n- `ObjectTypeDefinition`\n- `InterfaceTypeDefinition`\n- `EnumTypeDefinition`\n- `ScalarTypeDefinition`\n- `InputObjectTypeDefinition`\n- `UnionTypeDefinition`',
          },
          rootField: {
            type: 'boolean',
            description: 'Definitions within `Query`, `Mutation`, and `Subscription` root types.',
          },
          DirectiveDefinition: {
            type: 'boolean',
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#DirectiveDefinition).',
          },
          EnumTypeDefinition: {
            type: 'boolean',
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#EnumTypeDefinition).',
          },
          EnumValueDefinition: {
            type: 'boolean',
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#EnumValueDefinition).',
          },
          FieldDefinition: {
            type: 'boolean',
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#FieldDefinition).',
          },
          InputObjectTypeDefinition: {
            type: 'boolean',
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#InputObjectTypeDefinition).',
          },
          InputValueDefinition: {
            type: 'boolean',
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#InputValueDefinition).',
          },
          InterfaceTypeDefinition: {
            type: 'boolean',
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#InterfaceTypeDefinition).',
          },
          ObjectTypeDefinition: {
            type: 'boolean',
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#ObjectTypeDefinition).',
          },
          OperationDefinition: {
            type: 'boolean',
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#OperationDefinition).\n> You must use only comment syntax `#` and not description syntax `"""` or `"`.',
          },
          ScalarTypeDefinition: {
            type: 'boolean',
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#ScalarTypeDefinition).',
          },
          UnionTypeDefinition: {
            type: 'boolean',
            description:
              'Read more about this kind on [spec.graphql.org](https://spec.graphql.org/October2021/#UnionTypeDefinition).',
          },
        },
      },
    },
  },
  {
    name: 'require-field-of-type-query-in-mutation-result',
    description:
      'Allow the client in one round-trip not only to call mutation but also to get a wagon of data to update their application.\n> Currently, no errors are reported for result type `union`, `interface` and `scalar`.',
    recommended: false,
    url: 'https://the-guild.dev/graphql/eslint/rules/require-field-of-type-query-in-mutation-result',
    schema: null,
  },
  {
    name: 'require-nullable-fields-with-oneof',
    description: 'Require `input` or `type` fields to be non-nullable with `@oneOf` directive.',
    recommended: false,
    url: 'https://the-guild.dev/graphql/eslint/rules/require-nullable-fields-with-oneof',
    schema: null,
  },
  {
    name: 'require-nullable-result-in-root',
    description: 'Require nullable fields in root types.',
    recommended: false,
    url: 'https://the-guild.dev/graphql/eslint/rules/require-nullable-result-in-root',
    schema: null,
  },
  {
    name: 'require-type-pattern-with-oneof',
    description: 'Enforce types with `@oneOf` directive have `error` and `ok` fields.',
    recommended: false,
    url: 'https://the-guild.dev/graphql/eslint/rules/require-type-pattern-with-oneof',
    schema: null,
  },
  {
    name: 'strict-id-in-types',
    description:
      'Requires output types to have one unique identifier unless they do not have a logical one. Exceptions can be used to ignore output types that do not have unique identifiers.',
    recommended: true,
    url: 'https://the-guild.dev/graphql/eslint/rules/strict-id-in-types',
    schema: {
      type: 'array',
      maxItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          acceptedIdNames: {
            type: 'array',
            uniqueItems: true,
            minItems: 1,
            items: {
              type: 'string',
            },
            default: ['id'],
          },
          acceptedIdTypes: {
            type: 'array',
            uniqueItems: true,
            minItems: 1,
            items: {
              type: 'string',
            },
            default: ['ID'],
          },
          exceptions: {
            type: 'object',
            additionalProperties: false,
            properties: {
              types: {
                type: 'array',
                uniqueItems: true,
                minItems: 1,
                items: {
                  type: 'string',
                },
                description:
                  'This is used to exclude types with names that match one of the specified values.',
              },
              suffixes: {
                type: 'array',
                uniqueItems: true,
                minItems: 1,
                items: {
                  type: 'string',
                },
                description:
                  'This is used to exclude types with names with suffixes that match one of the specified values.',
              },
            },
          },
        },
      },
    },
  },
];
