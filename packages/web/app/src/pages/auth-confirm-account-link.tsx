import { useMutation, useQuery } from 'urql';
import { AuthCard, AuthCardStack } from '@/components/auth';
import { Meta } from '@/components/ui/meta';
import { Button } from '@/components/ui/primitives/button/button';
import { graphql } from '@/gql';
import { signOut } from '@/lib/auth/session';
import { Link, useLocation, useRouter } from '@tanstack/react-router';

const AccountLinkRequestQuery = graphql(`
  query AccountLinkRequestQuery($input: AccountLinkRequestInput!) {
    accountLinkRequest(input: $input) {
      ok {
        id
        email
        methodLabel
        oidcOrganizationSlug
        createdAt
      }
      error {
        message
      }
    }
  }
`);

const ConfirmAccountLinkMutation = graphql(`
  mutation ConfirmAccountLinkMutation($input: AccountLinkRequestInput!) {
    confirmAccountLink(input: $input) {
      ok {
        user {
          id
        }
      }
      error {
        message
      }
    }
  }
`);

const RejectAccountLinkMutation = graphql(`
  mutation RejectAccountLinkMutation($input: AccountLinkRequestInput!) {
    rejectAccountLink(input: $input) {
      ok {
        rejected
      }
      error {
        message
      }
    }
  }
`);

function AuthConfirmAccountLink(props: { requestId: string; token: string }) {
  const input = { requestId: props.requestId, token: props.token };
  const [query] = useQuery({ query: AccountLinkRequestQuery, variables: { input } });
  const [confirmMutation, confirm] = useMutation(ConfirmAccountLinkMutation);
  const [rejectMutation, reject] = useMutation(RejectAccountLinkMutation);
  const router = useRouter();
  const location = useLocation();

  // Back to this link once signed in with the right account; `/logout` would land on the home page.
  function signOutAndReturn() {
    void signOut().then(() =>
      router.navigate({
        to: '/auth',
        search: { redirectToPath: location.href },
      }),
    );
  }

  const continueButton = (
    <Button width="full" onSurface="raised" render={<Link to="/" />}>
      Continue
    </Button>
  );

  if (confirmMutation.data?.confirmAccountLink.ok) {
    return (
      <AuthCard
        title="Sign-in method added"
        description="You can now sign in to your account with the new method."
        content={<AuthCardStack>{continueButton}</AuthCardStack>}
      />
    );
  }

  if (rejectMutation.data?.rejectAccountLink.ok) {
    return (
      <AuthCard
        title="Request discarded"
        description="The sign-in method was not added to your account."
        content={<AuthCardStack>{continueButton}</AuthCardStack>}
      />
    );
  }

  const error =
    query.error?.message ??
    query.data?.accountLinkRequest.error?.message ??
    confirmMutation.error?.message ??
    confirmMutation.data?.confirmAccountLink.error?.message ??
    rejectMutation.error?.message ??
    rejectMutation.data?.rejectAccountLink.error?.message ??
    null;

  if (error) {
    return (
      <AuthCard
        title="Unable to add the sign-in method"
        content={
          <AuthCardStack>
            <p>{error}</p>
            <p className="text-sm text-fg-muted">
              Make sure you are signed in to the account with the email address the confirmation was
              sent to.
            </p>
            {continueButton}
            <Button variant="outline" width="full" onClick={signOutAndReturn}>
              Sign out and switch account
            </Button>
          </AuthCardStack>
        }
      />
    );
  }

  const request = query.data?.accountLinkRequest.ok;

  if (!request) {
    return (
      <AuthCard
        title="Loading"
        content={
          <AuthCardStack>
            <div className="flex justify-center">
              <div className="size-8 animate-spin rounded-full border-2 border-t-fg-muted" />
            </div>
          </AuthCardStack>
        }
      />
    );
  }

  const busy = confirmMutation.fetching || rejectMutation.fetching;

  return (
    <AuthCard
      title="Add a sign-in method?"
      content={
        <AuthCardStack>
          <p>
            Someone signed in with <span className="font-semibold">{request.email}</span> using{' '}
            <span className="font-semibold">{request.methodLabel}</span> on{' '}
            {new Date(request.createdAt).toLocaleString()}.
          </p>
          {request.oidcOrganizationSlug ? (
            <p>
              The identity provider was configured by the organization{' '}
              <span className="font-semibold">{request.oidcOrganizationSlug}</span>. Anyone can
              create an organization and configure an identity provider.
            </p>
          ) : null}
          <p>
            If you confirm, this sign-in method gives{' '}
            <span className="font-semibold">full access to your account</span>. Only confirm if you
            just signed in this way yourself.
          </p>
          <Button
            width="full"
            onSurface="raised"
            disabled={busy}
            onClick={() => void confirm({ input })}
            data-button-confirm-account-link
          >
            Add sign-in method
          </Button>
          <Button
            variant="outline"
            width="full"
            disabled={busy}
            onClick={() => void reject({ input })}
            data-button-reject-account-link
          >
            This wasn't me
          </Button>
        </AuthCardStack>
      }
    />
  );
}

export function AuthConfirmAccountLinkPage(props: { requestId: string; token: string }) {
  return (
    <>
      <Meta title="Add sign-in method" />
      <AuthConfirmAccountLink requestId={props.requestId} token={props.token} />
    </>
  );
}
