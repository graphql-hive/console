import humanId from 'human-id';
import { pollFor } from 'testkit/flow';
import { graphql } from 'testkit/gql';
import { execute } from 'testkit/graphql';
import { initSeed } from 'testkit/seed';
import { getServiceHost } from 'testkit/utils';
import { psql } from '@hive/postgres';
import * as emails from '../../../testkit/emails';
import { assertSignInUpSucceeded } from '../../../testkit/oidc-integration';

const baseUrl = await getServiceHost('server', 3001).then(r => `http://${r}`);

const AccountLinking_MeQuery = graphql(`
  query AccountLinking_MeQuery {
    me {
      id
      email
    }
  }
`);

const AccountLinking_SignInMethodsQuery = graphql(`
  query AccountLinking_SignInMethodsQuery {
    me {
      id
      signInMethods {
        type
        email
        oidcOrganizationSlug
      }
    }
  }
`);

const AccountLinking_MemberSignInMethodsQuery = graphql(`
  query AccountLinking_MemberSignInMethodsQuery($organizationSlug: String!) {
    organization: organizationBySlug(organizationSlug: $organizationSlug) {
      members {
        edges {
          node {
            user {
              id
              signInMethods {
                type
              }
            }
          }
        }
      }
    }
  }
`);

const AccountLinking_RequestQuery = graphql(`
  query AccountLinking_RequestQuery($input: AccountLinkRequestInput!) {
    accountLinkRequest(input: $input) {
      ok {
        id
        email
        methodLabel
        oidcOrganizationSlug
      }
      error {
        message
      }
    }
  }
`);

const AccountLinking_ConfirmMutation = graphql(`
  mutation AccountLinking_ConfirmMutation($input: AccountLinkRequestInput!) {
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

const AccountLinking_RejectMutation = graphql(`
  mutation AccountLinking_RejectMutation($input: AccountLinkRequestInput!) {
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

async function getViewer(accessToken: string) {
  const result = await execute({
    document: AccountLinking_MeQuery,
    authToken: accessToken,
  }).then(r => r.expectNoGraphQLErrors());
  return result.me;
}

/** What the page that started the sign-in polls while the owner has not confirmed yet. */
async function getLinkStatus(requestId: string): Promise<string> {
  const url = new URL('/auth-api/account-link-status', baseUrl);
  url.searchParams.set('requestId', requestId);
  const body = await fetch(url).then(res => res.json());
  return body.status;
}

/** The confirmation email is sent by a background task, so it arrives shortly after sign in. */
async function waitForLinkEmail(email: string): Promise<{
  input: { requestId: string; token: string };
  body: string;
}> {
  let found: { input: { requestId: string; token: string }; body: string } | undefined;
  await pollFor(
    async () => {
      for (const message of await emails.history(email)) {
        const match = message.body.match(
          /confirm-account-link\?requestId=([0-9a-f-]{36})(?:&amp;|&)token=([0-9a-f]+)/,
        );
        if (match) {
          found = { input: { requestId: match[1], token: match[2] }, body: message.body };
          return true;
        }
      }
      return false;
    },
    { maxWait: 20_000 },
  );
  if (!found) {
    throw new Error(`No account link confirmation email for ${email}`);
  }
  return found;
}

/**
 * Organization B (controlled by someone else) has an OIDC integration
 * that asserts the email address of the victim.
 */
async function setupForgedOIDCSignIn(victimEmail: string) {
  const seed = initSeed();
  const attacker = await seed.createOwner();
  const attackerOrg = await attacker.createOrg();
  const oidcIntegration = await attackerOrg.createOIDCIntegration();
  const oidc = await oidcIntegration.createMockServerAndUpdateIntegrationEndpoints();
  oidc.setUser({ email: victimEmail, userIdClaim: 'forged-' + victimEmail });

  return {
    attacker,
    attackerOrg,
    async signIn() {
      const auth = await oidc.runGetAuthorizationUrl();
      return oidc.runSignInUp({ state: auth.state });
    },
  };
}

test.concurrent(
  'OIDC identity asserting the email of an existing user is not linked without confirmation',
  async ({ expect }) => {
    const seed = initSeed();
    const victim = await seed.createOwner();
    const victimUser = await getViewer(victim.ownerToken);
    const forged = await setupForgedOIDCSignIn(victim.ownerEmail);

    const result = await forged.signIn();

    expect(result).toMatchObject({
      type: 'error',
      body: {
        status: 'SIGN_IN_UP_NOT_ALLOWED',
        reason: expect.stringContaining('already exists'),
      },
    });

    await using connection = await seed.createDbConnection();
    await expect(
      connection.pool.oneFirst(psql`
        SELECT count(*) FROM "users_linked_identities"
        WHERE "user_id" = ${victimUser.id}
      `),
    ).resolves.toBe(1);
    await expect(
      connection.pool.oneFirst(psql`
        SELECT count(*) FROM "user_identity_link_requests"
        WHERE "user_id" = ${victimUser.id}
      `),
    ).resolves.toBe(1);
    await expect(getViewer(victim.ownerToken)).resolves.toEqual(victimUser);
  },
);

test.concurrent(
  'only the owner can confirm a link request, and the identity signs in to their account afterwards',
  async ({ expect }) => {
    const seed = initSeed();
    const victim = await seed.createOwner();
    const victimUser = await getViewer(victim.ownerToken);
    const forged = await setupForgedOIDCSignIn(victim.ownerEmail);

    const pending = await forged.signIn();
    expect(pending).toMatchObject({ type: 'error' });
    const { input, body } = await waitForLinkEmail(victim.ownerEmail);

    // the owner is told what to sign in with; the browser that signed in is not
    expect(body).toContain('<li>Email and password</li>');
    expect(JSON.stringify(pending)).not.toContain('Email and password');

    // the browser that signed in gets the request id, to poll whether it may sign in again
    expect(pending).toMatchObject({ body: { linkRequestId: input.requestId } });
    await expect(getLinkStatus(input.requestId)).resolves.toBe('PENDING');

    // signing in again while the request is pending answers with the same request
    expect(await forged.signIn()).toMatchObject({
      type: 'error',
      body: { linkRequestId: input.requestId },
    });

    // someone else can neither see nor confirm the request, even with the token
    const foreignRequest = await execute({
      document: AccountLinking_RequestQuery,
      variables: { input },
      authToken: forged.attacker.ownerToken,
    }).then(r => r.expectNoGraphQLErrors());
    // told which account the link is for, instead of a link that looks broken
    expect(foreignRequest.accountLinkRequest.error?.message).toBe(
      `This confirmation link is for a different account. Sign in with the account for ${victim.ownerEmail} to confirm it.`,
    );

    const foreignConfirm = await execute({
      document: AccountLinking_ConfirmMutation,
      variables: { input },
      authToken: forged.attacker.ownerToken,
    }).then(r => r.expectNoGraphQLErrors());
    expect(foreignConfirm.confirmAccountLink.error?.message).toBe(
      foreignRequest.accountLinkRequest.error?.message,
    );

    // a wrong token is refused
    const wrongToken = await execute({
      document: AccountLinking_ConfirmMutation,
      variables: { input: { ...input, token: '0'.repeat(64) } },
      authToken: victim.ownerToken,
    }).then(r => r.expectNoGraphQLErrors());
    expect(wrongToken.confirmAccountLink.error?.message).toBe(
      'The confirmation link is invalid or has expired.',
    );

    const request = await execute({
      document: AccountLinking_RequestQuery,
      variables: { input },
      authToken: victim.ownerToken,
    }).then(r => r.expectNoGraphQLErrors());
    expect(request.accountLinkRequest.ok).toMatchObject({
      email: victim.ownerEmail,
      methodLabel: 'Single sign-on (OIDC)',
      oidcOrganizationSlug: forged.attackerOrg.organization.slug,
    });

    const confirm = await execute({
      document: AccountLinking_ConfirmMutation,
      variables: { input },
      authToken: victim.ownerToken,
    }).then(r => r.expectNoGraphQLErrors());
    expect(confirm.confirmAccountLink.ok?.user.id).toBe(victimUser.id);
    await expect(getLinkStatus(input.requestId)).resolves.toBe('CONFIRMED');

    // the request is used up
    const confirmAgain = await execute({
      document: AccountLinking_ConfirmMutation,
      variables: { input },
      authToken: victim.ownerToken,
    }).then(r => r.expectNoGraphQLErrors());
    expect(confirmAgain.confirmAccountLink.error).toBeTruthy();

    const result = await forged.signIn();
    assertSignInUpSucceeded(result);
    await expect(getViewer(result.accessToken)).resolves.toEqual(victimUser);

    // the account lists both sign-in methods, oldest first
    const methods = await execute({
      document: AccountLinking_SignInMethodsQuery,
      authToken: victim.ownerToken,
    }).then(r => r.expectNoGraphQLErrors());
    expect(methods.me.signInMethods).toEqual([
      { type: 'EMAIL_PASSWORD', email: victim.ownerEmail, oidcOrganizationSlug: null },
      {
        type: 'OIDC',
        email: victim.ownerEmail,
        oidcOrganizationSlug: forged.attackerOrg.organization.slug,
      },
    ]);
  },
);

test.concurrent('the sign-in methods of another user are not visible', async ({ expect }) => {
  const seed = initSeed();
  const owner = await seed.createOwner();
  const { organization, inviteAndJoinMember } = await owner.createOrg();
  const { member } = await inviteAndJoinMember();
  const ownerUser = await getViewer(owner.ownerToken);

  // the owner may list the members, but only sees their own sign-in methods
  const result = await execute({
    document: AccountLinking_MemberSignInMethodsQuery,
    variables: { organizationSlug: organization.slug },
    authToken: owner.ownerToken,
  }).then(r => r.expectNoGraphQLErrors());
  const users = result.organization?.members.edges.map(e => e.node.user) ?? [];
  expect(users.find(u => u.id === member.user.id)?.signInMethods).toBeNull();
  expect(users.find(u => u.id === ownerUser.id)?.signInMethods).toEqual([
    { type: 'EMAIL_PASSWORD' },
  ]);
});

test.concurrent('the status of an unknown link request is not pending', async ({ expect }) => {
  await expect(getLinkStatus(crypto.randomUUID())).resolves.toBe('NOT_PENDING');
  await expect(getLinkStatus('not-a-uuid')).resolves.toBe('NOT_PENDING');
});

test.concurrent('a rejected link request can not be confirmed', async ({ expect }) => {
  const seed = initSeed();
  const victim = await seed.createOwner();
  const forged = await setupForgedOIDCSignIn(victim.ownerEmail);

  expect(await forged.signIn()).toMatchObject({ type: 'error' });
  const { input } = await waitForLinkEmail(victim.ownerEmail);

  // rejecting does not require a session
  const reject = await execute({
    document: AccountLinking_RejectMutation,
    variables: { input },
  }).then(r => r.expectNoGraphQLErrors());
  expect(reject.rejectAccountLink.ok?.rejected).toBe(true);
  await expect(getLinkStatus(input.requestId)).resolves.toBe('NOT_PENDING');

  const confirm = await execute({
    document: AccountLinking_ConfirmMutation,
    variables: { input },
    authToken: victim.ownerToken,
  }).then(r => r.expectNoGraphQLErrors());
  expect(confirm.confirmAccountLink.error).toBeTruthy();

  expect(await forged.signIn()).toMatchObject({ type: 'error' });
});

test.concurrent(
  'OIDC identity is linked automatically if the integration verified the email domain',
  async ({ expect }) => {
    const seed = initSeed();
    const domain = humanId({ separator: '', capitalize: false }) + '.local';
    const owner = await seed.createOwner(true, 'admin@' + domain);
    const ownerUser = await getViewer(owner.ownerToken);
    const org = await owner.createOrg();
    const oidcIntegration = await org.createOIDCIntegration();
    await oidcIntegration.registerFakeDomain(domain);
    const oidc = await oidcIntegration.createMockServerAndUpdateIntegrationEndpoints();
    oidc.setUser({ email: owner.ownerEmail, userIdClaim: 'admin' });

    const auth = await oidc.runGetAuthorizationUrl();
    const result = await oidc.runSignInUp({ state: auth.state });
    assertSignInUpSucceeded(result);

    await expect(getViewer(result.accessToken)).resolves.toEqual(ownerUser);
  },
);

test.concurrent(
  'email/password sign up with the email of an existing user requires confirmation',
  async ({ expect }) => {
    const seed = initSeed();
    const email = seed.generateEmail();

    // the existing user signed up through an OIDC integration
    const owner = await seed.createOwner();
    const org = await owner.createOrg();
    const oidcIntegration = await org.createOIDCIntegration();
    const oidc = await oidcIntegration.createMockServerAndUpdateIntegrationEndpoints();
    oidc.setUser({ email, userIdClaim: 'existing' });
    const auth = await oidc.runGetAuthorizationUrl();
    assertSignInUpSucceeded(await oidc.runSignInUp({ state: auth.state }));

    const response = await fetch(baseUrl + '/auth-api/signup', {
      method: 'POST',
      body: JSON.stringify({
        formFields: [
          { id: 'email', value: email },
          { id: 'password', value: 'ILikeBigTurtlesAndICannotLie47!' },
        ],
      }),
      headers: { 'Content-Type': 'application/json' },
    }).then(res => res.json());

    expect(response).toMatchObject({
      status: 'SIGN_UP_NOT_ALLOWED',
      reason: expect.stringContaining('already exists'),
    });
    const { body } = await waitForLinkEmail(email);
    expect(body).toContain(
      `<li>Single sign-on (OIDC) via <strong>${org.organization.slug}</strong></li>`,
    );
  },
);
