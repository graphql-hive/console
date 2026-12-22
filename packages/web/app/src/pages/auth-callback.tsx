import { AuthCard, AuthCardStack } from '@/components/auth';
import { Meta } from '@/components/ui/meta';
import { Button } from '@/components/ui/primitives/button/button';
import { getAccountLinkStatus, type ThirdPartyProvider } from '@/lib/auth/api';
import { completeThirdPartyAuth, startThirdPartyAuth } from '@/lib/auth/third-party';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useRouter } from '@tanstack/react-router';

const providerDetailsMap: {
  [key in ThirdPartyProvider]: {
    name: string;
    failure: string;
    success: string;
  };
} = {
  github: {
    name: 'Github',
    failure: 'Github Authentication Failed',
    success: 'Continuing Github Authentication',
  },
  google: {
    name: 'Google',
    failure: 'Google Authentication Failed',
    success: 'Continuing Google Authentication',
  },
  okta: {
    name: 'Okta',
    failure: 'Okta Authentication Failed',
    success: 'Continuing Okta Authentication',
  },
  oidc: {
    name: 'OIDC',
    failure: 'OIDC Authentication Failed',
    success: 'Continuing OIDC Authentication',
  },
};

const LINK_STATUS_POLL_INTERVAL_MS = 10_000;

/**
 * The identity's email address belongs to an existing account, whose owner was emailed to confirm
 * adding this sign-in method. Waits for that and offers to sign in again once it is confirmed.
 */
function AccountLinkPending(props: {
  provider: ThirdPartyProvider;
  linkRequestId: string;
  reason: string;
  redirectToPath: string;
  oidcId: string | undefined;
}) {
  const providerDetails = providerDetailsMap[props.provider];
  const status = useQuery({
    queryKey: ['account-link-status', props.linkRequestId],
    queryFn: () => getAccountLinkStatus({ requestId: props.linkRequestId }),
    // Stops once the request is settled; a failed poll (e.g. rate limited) is tried again.
    refetchInterval: query =>
      query.state.data === 'CONFIRMED' || query.state.data === 'NOT_PENDING'
        ? false
        : LINK_STATUS_POLL_INTERVAL_MS,
    retry: false,
  });
  const signInAgain = useMutation({
    mutationFn: () => startThirdPartyAuth(props.provider, props.redirectToPath, props.oidcId),
  });

  const signInAgainButton = (label: string) => (
    <Button
      width="full"
      onSurface="raised"
      disabled={signInAgain.isPending}
      onClick={() => signInAgain.mutate()}
      data-button-account-link-sign-in-again
    >
      {label}
    </Button>
  );
  const signInError = signInAgain.error ? (
    <p className="text-sm text-critical">{signInAgain.error.message}</p>
  ) : null;

  if (status.data === 'CONFIRMED') {
    return (
      <AuthCard
        title="Sign-in method added"
        description={`The new sign-in method was confirmed. Sign in again with ${providerDetails.name} to continue.`}
        content={
          <AuthCardStack>
            {signInAgainButton(`Sign in with ${providerDetails.name}`)}
            {signInError}
          </AuthCardStack>
        }
      />
    );
  }

  if (status.data === 'NOT_PENDING') {
    return (
      <AuthCard
        title="Sign-in method not added"
        description="The request was declined or has expired. Trying again sends a new confirmation email to the account owner."
        content={
          <AuthCardStack>
            {signInAgainButton('Try again')}
            {signInError}
            <Button
              variant="outline"
              width="full"
              render={<Link to="/auth/sign-in" search={{ redirectToPath: props.redirectToPath }} />}
            >
              Back to sign in
            </Button>
          </AuthCardStack>
        }
      />
    );
  }

  return (
    <AuthCard
      title="Confirm the new sign-in method"
      description={props.reason}
      content={
        <AuthCardStack>
          <div className="flex items-center gap-3 text-sm text-fg-muted">
            <div className="size-4 shrink-0 animate-spin rounded-full border-2 border-t-fg-muted" />
            <span>Waiting for confirmation. This page updates once it is confirmed.</span>
          </div>
        </AuthCardStack>
      }
    />
  );
}

function AuthCallback(props: { provider: ThirdPartyProvider }) {
  const router = useRouter();
  const auth = useQuery({
    gcTime: 0, // disabled caching
    queryKey: ['auth-callback', props.provider], // this is a unique key, but we don't use it really as cache is disabled (see gcTime)
    refetchOnWindowFocus: false,
    retryOnMount: false,
    // The server accepts the callback's state once; a retry could only fail.
    retry: false,
    queryFn() {
      return completeThirdPartyAuth(props.provider);
    },
  });
  const providerDetails = providerDetailsMap[props.provider];

  if (auth.isError) {
    return <AuthCard title={providerDetails.failure} description={auth.error.message} />;
  }

  if (auth.isSuccess) {
    if (auth.data.status === 'OK') {
      void router.navigate({
        to: auth.data.redirectToPath,
      });
    } else if (auth.data.linkRequestId) {
      return (
        <AccountLinkPending
          provider={props.provider}
          linkRequestId={auth.data.linkRequestId}
          reason={auth.data.reason}
          redirectToPath={auth.data.redirectToPath}
          oidcId={auth.data.oidcId}
        />
      );
    } else {
      return <AuthCard title={providerDetails.failure} description={auth.data.reason} />;
    }
  }

  return (
    <AuthCard
      title={providerDetails.success}
      description="You are being redirected to Hive Console."
    />
  );
}

export function AuthCallbackPage(props: { provider: ThirdPartyProvider }) {
  return (
    <>
      <Meta title="Redirecting" />
      <AuthCallback provider={props.provider} />
    </>
  );
}
