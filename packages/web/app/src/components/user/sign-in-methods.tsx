import type { ComponentType } from 'react';
import { KeyRound, UserLock } from 'lucide-react';
import { GitHubIcon, GoogleIcon, OktaIcon, OpenIdIcon } from '@/components/ui/brand-icon';
import { TimeAgo } from '@/components/ui/time-ago';
import { FragmentType, graphql, useFragment } from '@/gql';
import { UserSignInMethodType } from '@/gql/graphql';

const signInMethodDisplay: Record<
  UserSignInMethodType,
  { Icon: ComponentType<{ className?: string }>; label: string }
> = {
  [UserSignInMethodType.EmailPassword]: { Icon: UserLock, label: 'Email and password' },
  [UserSignInMethodType.Github]: { Icon: GitHubIcon, label: 'GitHub' },
  [UserSignInMethodType.Google]: { Icon: GoogleIcon, label: 'Google' },
  [UserSignInMethodType.Okta]: { Icon: OktaIcon, label: 'Okta' },
  [UserSignInMethodType.Oidc]: { Icon: OpenIdIcon, label: 'Single sign-on (OIDC)' },
};

export const UserSignInMethods_UserFragment = graphql(`
  fragment UserSignInMethods_UserFragment on User {
    signInMethods {
      id
      type
      email
      oidcOrganizationSlug
      addedAt
    }
  }
`);

/** The sign-in methods connected to the viewer's account, each of which can sign in to it. */
export function UserSignInMethods(props: {
  user: FragmentType<typeof UserSignInMethods_UserFragment> | null | undefined;
}) {
  const user = useFragment(UserSignInMethods_UserFragment, props.user);
  const methods = user?.signInMethods ?? [];

  return (
    <section className="flex flex-col gap-2" data-testid="user-sign-in-methods">
      <h3 className="text-sm font-medium text-fg-default">Sign-in methods</h3>
      <p className="text-sm text-fg-muted">Each of these can sign in to your account.</p>
      {methods.length === 0 ? (
        <p className="text-sm text-fg-muted">
          <KeyRound className="mr-2 inline size-4" />
          No sign-in methods found.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-md border border-line">
          {methods.map(method => {
            const display = signInMethodDisplay[method.type];
            return (
              <li key={method.id} className="flex items-center gap-3 px-3 py-2">
                <display.Icon className="size-4 shrink-0" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm text-fg-default">
                    {display.label}
                    {method.oidcOrganizationSlug ? (
                      <span className="text-fg-muted"> · {method.oidcOrganizationSlug}</span>
                    ) : null}
                  </span>
                  <span className="truncate text-xs text-fg-muted">{method.email}</span>
                </div>
                <span className="shrink-0 text-xs text-fg-muted">
                  Added <TimeAgo date={method.addedAt} />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
