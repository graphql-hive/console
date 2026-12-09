import type { CodeExcerptProps } from '../components/blocks/code-excerpt/code-excerpt';
import { operationBodies } from './insights';

/** A few lines of each kind of code a CodeExcerpt shows. */
export const codeExcerpts = {
  type: { code: 'type User {\n  id: ID!\n}' },
  operation: { code: operationBodies.query },
  variables: { language: 'json', code: '{\n  "organizationSlug": "acme"\n}' },
  response: {
    language: 'json',
    code: `{
  "data": {
    "organization": {
      "members": [
        { "id": "m_01", "fullName": "Sam Rivera" },
        { "id": "m_02", "fullName": "Alex Chen" }
      ]
    }
  }
}`,
  },
  longLines: {
    code: `query MemberListWithEveryFilter($organizationSlug: String!, $first: Int!, $after: String, $role: MemberRoleFilter, $search: String) {
  organization(slug: $organizationSlug) {
    members(first: $first, after: $after, role: $role, search: $search) { edges { node { id fullName } } }
  }
}`,
  },
} satisfies Record<string, CodeExcerptProps>;
