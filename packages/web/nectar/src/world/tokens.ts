import { hash, idOf, nextOf } from './ids';
import { length } from './time';
import type { AccessToken } from './types';
import type { MemberNode, OrganizationNode, ProjectNode, World } from './world';

export type TokenKind = 'OrganizationAccessToken' | 'ProjectAccessToken' | 'PersonalAccessToken';

export type TokenNode = {
  __typename: TokenKind;
  id: string;
  organization: OrganizationNode;
  /** The project of a project's token. */
  project?: ProjectNode;
  /** The member a personal token belongs to. */
  member?: MemberNode;
  data: AccessToken;
  /** When a token made in the session runs out. One from the world says so in its data. */
  expiresAt?: string | null;
};

// The API marks whose token a key is: an organization's, a project's or a user's.
const letter: Record<TokenKind, string> = {
  OrganizationAccessToken: 'o',
  ProjectAccessToken: 'p',
  PersonalAccessToken: 'u',
};

/** The key a token is used by, in the API's format. Only shown when the token is made. */
export function keyOf(token: Pick<TokenNode, '__typename' | 'id'>): string {
  const secret = [1, 2, 3, 4, 5, 6, 7, 8]
    .map(seed => hash(token.id, seed).toString(16).padStart(8, '0'))
    .join('');
  return `hv${letter[token.__typename]}1/${btoa(`${token.id}:${secret}`)}`;
}

const held = new WeakMap<OrganizationNode, TokenNode[]>();

/**
 * Every access token in an organization, newest first, as a list a mutation can change: its own,
 * its projects' and its members' personal ones.
 */
export function tokensOf(world: World, organization: OrganizationNode): TokenNode[] {
  let tokens = held.get(organization);
  if (!tokens) {
    const slug = organization.data.slug;
    tokens = [
      ...(organization.data.tokens ?? []).map(
        (data): TokenNode => ({
          __typename: 'OrganizationAccessToken',
          id: idOf('token', slug, data.title),
          organization,
          data,
        }),
      ),
      ...world.projectsOf(organization).flatMap(project =>
        (project.data.tokens ?? []).map(
          (data): TokenNode => ({
            __typename: 'ProjectAccessToken',
            id: idOf('token', slug, 'project', project.data.slug, data.title),
            organization,
            project,
            data,
          }),
        ),
      ),
      ...world.membersOf(organization).flatMap(member =>
        (member.data.tokens ?? []).map(
          (data): TokenNode => ({
            __typename: 'PersonalAccessToken',
            id: idOf('token', slug, 'member', member.person.key, data.title),
            organization,
            member,
            data,
          }),
        ),
      ),
    ].sort((a, b) => length(a.data.created) - length(b.data.created));
    held.set(organization, tokens);
  }
  return tokens;
}

/** Puts a new token first in its organization. */
export function addToken(
  world: World,
  token: Omit<TokenNode, 'id'> & { expiresAt: string | null },
): TokenNode {
  const node: TokenNode = {
    ...token,
    id: idOf(
      'token',
      token.organization.data.slug,
      token.data.title,
      String(nextOf('tokens-made')),
    ),
  };
  tokensOf(world, token.organization).unshift(node);
  return node;
}

export function removeToken(world: World, token: TokenNode): void {
  const tokens = tokensOf(world, token.organization);
  tokens.splice(tokens.indexOf(token), 1);
}
