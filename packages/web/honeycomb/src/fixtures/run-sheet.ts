import { operationBodies } from './insights';

const endpoint = 'https://api.the-guild.dev/graphql';

/** Figma's four kinds of RunSheet, as each is drawn. */
export const runSheets = {
  field: {
    title: 'Try User.fullName',
    description:
      'A starter query that selects this field, run from your browser against the endpoint set for this target. Edit it before you run it; nothing is saved.',
    operationLabel: 'Query',
    operation: 'query TryUserFullName {\n  me {\n    id\n    fullName\n  }\n}',
    variables: '{}',
    endpoint: `POST ${endpoint}`,
    result: {
      label: 'Response · 200 · 142 ms',
      code: '{\n  "data": {\n    "me": {\n      "id": "usr_01",\n      "fullName": "User"\n    }\n  }\n}',
    },
  },
  variables: {
    title: 'Run MemberList',
    description:
      'This operation takes variables, and Hive doesn’t store the values clients sent. Fill them in before you run it; nothing is saved.',
    operationLabel: 'Query',
    operation: operationBodies.query,
    variables: '{\n  "organizationSlug": ""\n}',
    endpoint: `POST ${endpoint}`,
    result: { label: 'Response' },
  },
  mutation: {
    title: 'Run UpdateProfile',
    description: 'Check the operation and its variables before you run it; nothing is saved.',
    warning: 'This is a mutation. Running it changes data at the endpoint below.',
    operationLabel: 'Mutation',
    operation: operationBodies.mutation,
    variables: '{\n  "input": {}\n}',
    endpoint: `POST ${endpoint}`,
    result: { label: 'Response' },
  },
  subscription: {
    title: 'Run MemberAdded',
    description: 'Subscriptions stay open and stream events until you stop them. Nothing is saved.',
    operationLabel: 'Subscription',
    operation: operationBodies.subscription,
    variables: '{\n  "organizationSlug": "the-guild"\n}',
    endpoint: `Listening · ${endpoint}`,
    result: {
      label: 'Events · 3 received',
      code: [7, 8, 9]
        .map(n => `{ "data": { "memberAdded": { "id": "usr_0${n}", "fullName": "User" } } }`)
        .join('\n'),
    },
  },
} satisfies Record<
  string,
  {
    title: string;
    description: string;
    warning?: string;
    operationLabel: string;
    operation: string;
    variables: string;
    endpoint: string;
    result: { label: string; code?: string };
  }
>;

/** Undrawn in Figma: a run that failed, as the text of the response. */
export const runSheetFailed = {
  label: 'Response · Failed',
  code: '{\n  "errors": [\n    { "message": "Failed to fetch. Check the endpoint and that it allows requests from this page." }\n  ]\n}',
};
