import { graphql } from '../__generated__';
import type { ActivityKind, ProfileQuery } from '../__generated__/graphql';
import type { Preference } from '../../components/blocks/profile/preferences-block';
import { nectar } from '../nectar';
import {
  activityPreferences,
  bellPreferences,
  profileWords,
  type HiddenItemFixture,
  type PersonalTokenOrganizationFixture,
} from '../profile-settings';
import type { TokenFormFilled } from '../use-token-form';
import { periods } from './access-tokens';
import { longDateOf } from './format';

/** The signed-in person, what they set for themselves, and their own tokens in each organization. */
export const ProfileDocument = graphql(`
  query Profile {
    me {
      id
      fullName
      displayName
    }
    viewerPreferences {
      bellOnlyForAttention
      activityKinds
      hiddenItems {
        id
        type
        banner
        hiddenAt
        organization {
          id
          slug
        }
        target {
          id
          slug
          project {
            id
            slug
          }
        }
      }
    }
    organizations {
      nodes {
        id
        slug
        viewerCanManagePersonalAccessTokens
        me {
          id
          accessTokens(first: 20) {
            edges {
              node {
                id
                title
                firstCharacters
                createdAt
                expiresAt
              }
            }
          }
        }
      }
    }
  }
`);

export const UpdateProfileDocument = graphql(`
  mutation UpdateProfile($input: UpdateMeInput!) {
    updateMe(input: $input) {
      error {
        message
        inputErrors {
          fullName
          displayName
        }
      }
    }
  }
`);

export const UpdatePreferencesDocument = graphql(`
  mutation UpdatePreferences($input: UpdateViewerPreferencesInput!) {
    updateViewerPreferences(input: $input) {
      error {
        message
      }
    }
  }
`);

export const ShowHiddenItemDocument = graphql(`
  mutation ShowHiddenItem($input: ShowHiddenItemInput!) {
    showHiddenItem(input: $input) {
      error {
        message
      }
    }
  }
`);

export const CreatePersonalAccessTokenDocument = graphql(`
  mutation CreatePersonalAccessToken($input: CreatePersonalAccessTokenInput!) {
    createPersonalAccessToken(input: $input) {
      ok {
        privateAccessKey
        createdPersonalAccessToken {
          id
        }
      }
      error {
        message
        details {
          title
          description
        }
      }
    }
  }
`);

/** Saves the names. Answers with what the API said about each, and why it refused otherwise. */
export function saveProfile(names: { fullName: string; displayName: string }) {
  const answer = nectar.mutate(UpdateProfileDocument, { input: names });
  const error = answer.data?.updateMe.error;
  return {
    fullName: error?.inputErrors.fullName ?? undefined,
    displayName: error?.inputErrors.displayName ?? undefined,
    refused: answer.errors?.[0]?.message ?? error?.message,
  };
}

const kinds: Record<string, ActivityKind> = {
  schema: 'SCHEMA',
  alerts: 'ALERTS',
  organization: 'ORGANIZATION',
};

/** The bell's switch and the Activity switches, as the person has them. */
export function toPreferences(data: ProfileQuery | undefined): {
  bell: Preference[];
  activity: Preference[];
} {
  const preferences = data?.viewerPreferences;
  return {
    bell: bellPreferences.map(entry => ({
      ...entry,
      on: preferences?.bellOnlyForAttention ?? entry.on,
    })),
    activity: activityPreferences.map(entry => ({
      ...entry,
      on: preferences ? preferences.activityKinds.includes(kinds[entry.id]!) : entry.on,
    })),
  };
}

/** What flipping one switch sends: the bell's own setting, or the kinds of activity left on. */
export function preferenceInput(data: ProfileQuery | undefined, id: string, on: boolean) {
  if (!(id in kinds)) {
    return { bellOnlyForAttention: on };
  }
  const now = data?.viewerPreferences.activityKinds ?? [];
  const kind = kinds[id]!;
  return { activityKinds: on ? [...new Set([...now, kind])] : now.filter(one => one !== kind) };
}

export const toHiddenItems = (data: ProfileQuery | undefined): HiddenItemFixture[] =>
  (data?.viewerPreferences.hiddenItems ?? []).map(item => {
    const place = [item.organization.slug, item.target?.project.slug, item.target?.slug]
      .filter(Boolean)
      .join(' / ');
    const day = longDateOf(item.hiddenAt);
    return item.type === 'GETTING_STARTED'
      ? {
          id: item.id,
          title: profileWords.gettingStarted,
          description: profileWords.hidden(place, day),
        }
      : {
          id: item.id,
          title: profileWords.banners[item.banner ?? ''] ?? item.banner ?? '',
          description: profileWords.dismissed(place, day),
        };
  });

/** The person's organizations, each with their own tokens there. */
export const toTokenOrganizations = (
  data: ProfileQuery | undefined,
  now: Date,
): PersonalTokenOrganizationFixture[] =>
  (data?.organizations.nodes ?? []).map(organization => ({
    id: organization.id,
    name: organization.slug,
    canCreate: organization.viewerCanManagePersonalAccessTokens,
    tokens: (organization.me?.accessTokens.edges ?? []).map(({ node: token }) => {
      const start = `${token.firstCharacters}…`;
      const day = token.expiresAt == null ? undefined : longDateOf(token.expiresAt);
      const expired =
        token.expiresAt != null && new Date(token.expiresAt).getTime() <= now.getTime();
      return {
        id: token.id,
        title: token.title,
        subtitle: profileWords.tokenSubtitle(token.firstCharacters, longDateOf(token.createdAt)),
        expires: !day
          ? profileWords.noExpiry
          : expired
            ? profileWords.expired(day)
            : profileWords.expires(day),
        expired: expired || undefined,
        token: start,
        expiry: !day ? profileWords.never : expired ? profileWords.expiredOn(day) : day,
      };
    }),
  }));

/**
 * Creates a personal token on everything the person's role reaches in the organization picked.
 * Answers with the token, shown once, or with why it was refused.
 */
export function createPersonalToken(filled: TokenFormFilled): { key?: string; refused?: string } {
  const answer = nectar.mutate(CreatePersonalAccessTokenDocument, {
    input: {
      organization: { bySelector: { organizationSlug: filled.organization } },
      title: filled.name,
      description: filled.about || null,
      expirationPeriod: periods[filled.expires] ?? 'NEVER',
      permissions: [...filled.allowed],
      resources: { mode: 'ALL' },
    },
  });
  const result = answer.data?.createPersonalAccessToken;
  return {
    key: result?.ok?.privateAccessKey,
    refused:
      answer.errors?.[0]?.message ??
      result?.error?.details?.title ??
      result?.error?.details?.description ??
      result?.error?.message,
  };
}
