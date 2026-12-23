import { FastifyReply, type FastifyInstance, type FastifyRequest } from 'fastify';
import * as oidClient from 'openid-client';
import z from 'zod';
import cookie from '@fastify/cookie';
import {
  AuditLogRecorder,
  Storage,
  User,
  type AuditLogSchemaEvent,
  type ClickHouse,
  type Logger,
} from '@hive/api';
import type { Actor } from '@hive/api/modules/auth/lib/authz';
import {
  AccessTokenKeyContainer,
  comparePassword,
  createAccessToken,
  createFrontToken,
  createRefreshToken,
  getPasswordResetHash,
  hashPassword,
  parseAccessToken,
  parseRefreshToken,
  sha256,
} from '@hive/api/modules/auth/lib/supertokens-at-home/crypto';
import type { AccountLinking } from '@hive/api/modules/auth/providers/account-linking';
import type { EmailVerification } from '@hive/api/modules/auth/providers/email-verification';
import { OAuthCache } from '@hive/api/modules/auth/providers/oauth-cache';
import {
  EmailPasswordOrThirdPartyUser,
  SuperTokensStore,
} from '@hive/api/modules/auth/providers/supertokens-store';
import { OIDCIntegrationStore } from '@hive/api/modules/oidc-integrations/providers/oidc-integration.store';
import { ProvisionedUsersStore } from '@hive/api/modules/organization/providers/provisioned-users-store';
import { RedisRateLimiter } from '@hive/api/modules/shared/providers/redis-rate-limiter';
import type { OIDCIntegration } from '@hive/api/shared/entities';
import { Encryptor, invariant } from '@hive/service-common';
import { TaskScheduler } from '@hive/workflows/kit';
import {
  PASSWORD_RESET_LINK_VALID_MINUTES,
  PasswordResetTask,
} from '@hive/workflows/tasks/password-reset';
import { env } from './environment';
import { createBrokerFetch } from './oauth-fetch';
import {
  createOIDCFetch,
  describeTokenErrorBody,
  describeUserInfoBody,
  OIDCRequestError,
  type OIDCResponse,
} from './oidc-fetch';
import { createNewSession, validatePassword } from './supertokens-at-home/shared';
import type { WorkloadIdentityFederationProvider } from './workload-identity-federation';

type BroadcastOIDCIntegrationLog = (oidcOrganizationId: string, message: string) => void;

const oauthFetch = createBrokerFetch(fetch, env.requestBroker);
const oidcFetch = createOIDCFetch({
  requestBroker: env.requestBroker,
  allowedPrivateHosts: env.organizationOIDCAllowedPrivateHosts,
});

/**
 * Registers the routes of the Supertokens at Home implementation to a fastify instance.
 */
export async function registerSupertokensAtHome(
  server: FastifyInstance,
  storage: Storage,
  oidcIntegrations: OIDCIntegrationStore,
  taskScheduler: TaskScheduler,
  crypto: Encryptor,
  rateLimiter: RedisRateLimiter,
  oauthCache: OAuthCache,
  broadcastLog: BroadcastOIDCIntegrationLog,
  secrets: {
    refreshTokenKey: string;
    accessTokenKey: string;
  },
  workloadIdentityFederation: WorkloadIdentityFederationProvider | null,
  isSCIMEnabled: boolean,
  auditLog: {
    logger: Logger;
    clickHouse: ClickHouse;
    emailVerification: EmailVerification;
  },
  accountLinking: AccountLinking,
) {
  const supertokensStore = new SuperTokensStore(storage.pool, server.log);

  const ACCOUNT_LINK_CONFIRMATION_REQUIRED_MESSAGE =
    'An account with this email address already exists. We sent an email to its owner to confirm adding this sign-in method to it.';

  const enabledSignInMethods: SignInMethod[] = ['emailpassword'];
  if (env.auth.github) {
    enabledSignInMethods.push('github');
  }
  if (env.auth.google) {
    enabledSignInMethods.push('google');
  }
  if (env.auth.okta) {
    enabledSignInMethods.push('okta');
  }
  if (env.auth.organizationOIDC) {
    enabledSignInMethods.push('oidc');
  }

  /**
   * The identity can only be linked to the existing user with the same email address after its
   * owner confirmed it. Store the request and email the owner. No session is created.
   * The returned request id goes to the browser, which polls `/auth-api/account-link-status`.
   */
  async function requestIdentityLink(
    req: FastifyRequest,
    args: {
      pendingUser: User;
      identityId: string;
      email: string;
      method: SignInMethod;
      oidcIntegration: OIDCIntegration | null;
    },
  ) {
    req.log.debug(
      'identity email is not proven, linking requires confirmation. (method=%s)',
      args.method,
    );

    const { requestId } = await accountLinking.requestLink({
      user: args.pendingUser,
      identityId: args.identityId,
      email: args.email,
      method: args.method,
      oidcIntegrationId: args.oidcIntegration?.id ?? null,
      enabledMethods: enabledSignInMethods,
    });

    recordSignInFailedAuditLog(req, {
      email: args.email,
      method: args.method,
      reason: 'ACCOUNT_LINK_CONFIRMATION_REQUIRED',
      oidcIntegration: args.oidcIntegration,
    });

    return requestId;
  }

  /** Whether an email/password identity proved its email address (via email verification). */
  async function isEmailPasswordIdentityEmailVerified(identityId: string, email: string) {
    const result = await auditLog.emailVerification.checkUserEmailVerified({
      userIdentityId: identityId,
      email,
    });
    return result.verified;
  }

  /**
   * Resolve the organizations that should receive the audit log event for a sign in attempt.
   *
   * Signing in is not scoped to a single organization, so we attribute the attempt to the
   * organization with a legitimate interest in it:
   * - For OIDC sign ins, only the organization linked to the OIDC integration, as the attempt went
   *   through its identity provider.
   *   The organization that verified the email domain is intentionally NOT notified. The email
   *   address is asserted by an identity provider controlled by another organization, so:
   *   - it would leak the relationship between that other organization and the user (incl. the
   *     OIDC integration id, which can be mapped to the organization via the public OIDC lookup)
   *   - any organization could inject spoofed sign in events for arbitrary email addresses into
   *     the audit log of the domain owner.
   *   If the domain is verified by the same organization, it is already covered.
   * - Otherwise, the organization that verified the domain of `email`, as it proved ownership
   *   of that domain via DNS and therefore of every account (and attempt) using an email
   *   address on it. A verified domain belongs to at most one organization.
   *   The email address may be unproven (failed attempts, or successful sign ins with an
   *   unverified email address). In that case the event must not claim an identity (empty
   *   actor), see `recordSignInSuccessAuditLog`.
   *
   * We deliberately do not attribute sign ins to all organizations the user is a member of,
   * as this would share the IP address and user agent of the user with organizations that
   * have no ownership over the account.
   */
  async function resolveSignInAuditLogOrganizationIds(args: {
    email: string | null;
    oidcIntegration: OIDCIntegration | null;
  }): Promise<Array<string>> {
    if (args.oidcIntegration) {
      return [args.oidcIntegration.linkedOrganizationId];
    }

    if (!args.email) {
      return [];
    }

    const emailDomain = getEmailDomain(args.email);

    if (!emailDomain) {
      return [];
    }

    const verifiedDomain = await oidcIntegrations.findVerifiedDomainByName(emailDomain);

    return verifiedDomain ? [verifiedDomain.organizationId] : [];
  }

  /**
   * Record a sign in attempt in the background, so it does not delay the response.
   */
  function recordSignInAttemptAuditLog(
    req: FastifyRequest,
    resolveArgs: () => Promise<{
      /** The email address used for attributing the attempt to the verified domain owner. */
      email: string | null;
      oidcIntegration: OIDCIntegration | null;
      actor: Actor | null;
      event: AuditLogSchemaEvent;
    }>,
  ) {
    void (async () => {
      const args = await resolveArgs();
      const organizationIds = await resolveSignInAuditLogOrganizationIds({
        oidcIntegration: args.oidcIntegration,
        email: args.email,
      });

      if (organizationIds.length === 0) {
        return;
      }

      const client = AuditLogRecorder.resolveClient(req, env.clientIPHeaderName);

      await Promise.all(
        organizationIds.map(organizationId =>
          AuditLogRecorder.record(
            auditLog,
            args.actor,
            {
              ...args.event,
              organizationId,
            },
            client,
          ),
        ),
      );
    })().catch(error => {
      req.log.error(error, 'Failed to record sign in audit log.');
    });
  }

  /**
   * Record a successful sign in.
   *
   * For non-OIDC sign ins, signing in succeeds before the email address is verified
   * (verification is enforced afterwards by the GraphQL API). Anyone can create an account
   * (or use a provider account) with an arbitrary email address on a verified domain.
   * The domain owner should still see these sign ins, but the event must not claim that the user
   * owning the email address signed in. So if the email address is not proven, the actor is
   * empty and the event is flagged with `emailVerified: false`.
   */
  function recordSignInSuccessAuditLog(
    req: FastifyRequest,
    args: {
      user: User;
      superTokensUserId: string;
      method: SignInMethod;
      oidcIntegration: OIDCIntegration | null;
      /**
       * The email address the identity provider (GitHub, Google) reports as verified.
       * `null` if the provider did not verify it or does not report it.
       */
      providerVerifiedEmail: string | null;
      /** Whether the Hive user was created as part of this sign in (sign up). */
      newUser: boolean;
    },
  ) {
    recordSignInAttemptAuditLog(req, async () => {
      const email = args.user.email.toLowerCase();
      const actor: Actor = {
        type: 'user',
        user: args.user,
        oidcIntegrationId: args.oidcIntegration?.id ?? null,
      };

      if (args.oidcIntegration) {
        // The identity is asserted by the identity provider of the organization receiving the event.
        return {
          email: null,
          oidcIntegration: args.oidcIntegration,
          actor,
          event: {
            eventType: 'USER_SIGNED_IN',
            metadata: {
              method: args.method,
              email,
              emailVerified: null,
              oidcIntegrationId: args.oidcIntegration.id,
              newUser: args.newUser,
            },
          },
        };
      }

      const emailVerified =
        args.method === 'emailpassword'
          ? await auditLog.emailVerification
              .checkUserEmailVerified({ userIdentityId: args.superTokensUserId, email })
              .then(result => result.verified)
          : // the stored email can differ from the email currently reported by the provider
            args.providerVerifiedEmail?.toLowerCase() === email;

      return {
        email,
        oidcIntegration: null,
        actor: emailVerified ? actor : null,
        event: {
          eventType: 'USER_SIGNED_IN',
          metadata: {
            method: args.method,
            email,
            emailVerified,
            oidcIntegrationId: null,
            newUser: args.newUser,
          },
        },
      };
    });
  }

  /**
   * Record a failed sign in attempt.
   * The actor is always empty, as the person attempting to sign in is not authenticated.
   */
  function recordSignInFailedAuditLog(
    req: FastifyRequest,
    args: {
      email: string | null;
      method: SignInMethod;
      reason: SignInFailureReason;
      oidcIntegration: OIDCIntegration | null;
    },
  ) {
    recordSignInAttemptAuditLog(req, async () => ({
      // OIDC attempts are only attributed to the organization linked to the OIDC integration
      email: args.oidcIntegration ? null : args.email,
      oidcIntegration: args.oidcIntegration,
      actor: null,
      event: {
        eventType: 'USER_SIGN_IN_FAILED',
        metadata: {
          method: args.method,
          reason: args.reason,
          email: args.email,
          oidcIntegrationId: args.oidcIntegration?.id ?? null,
        },
      },
    }));
  }

  const accessTokenKey = new AccessTokenKeyContainer(secrets.accessTokenKey);

  await server.register(cookie, {
    hook: 'onRequest',
    parseOptions: {},
  });

  function unsetAuthCookies(reply: FastifyReply) {
    return reply
      .setCookie('sRefreshToken', '', {
        httpOnly: true,
        secure: true,
        path: '/auth-api/session/refresh',
        sameSite: 'lax',
        expires: new Date(0),
      })
      .setCookie('sAccessToken', '', {
        httpOnly: true,
        secure: true,
        path: '/',
        sameSite: 'lax',
        expires: new Date(0),
      });
  }

  /** Verify whether the domain is allowed to do non-oidc sign in */
  async function isNonOIDCSignUpAllowedForEmailAddress(
    email: string,
    user: EmailPasswordOrThirdPartyUser | null,
  ) {
    const emailDomain = getEmailDomain(email);
    const verifiedDomain = emailDomain
      ? await oidcIntegrations.findVerifiedDomainByName(emailDomain)
      : null;

    if (!verifiedDomain) {
      return {
        type: 'success' as const,
      };
    }

    const oidcIntegration = await storage.getOIDCIntegrationById({
      oidcIntegrationId: verifiedDomain.oidcIntegrationId,
    });

    if (!oidcIntegration?.oidcForVerifiedDomainsRequired) {
      return {
        type: 'success' as const,
      };
    }

    if (!user) {
      return {
        type: 'error' as const,
      };
    }

    const isUserAdminOfOrganization = await new ProvisionedUsersStore(
      storage.pool,
    ).isIdentityAdminOfOrganization(user.userId, oidcIntegration.linkedOrganizationId);

    if (!isUserAdminOfOrganization) {
      return {
        type: 'error' as const,
      };
    }

    return {
      type: 'success' as const,
    };
  }

  const OIDCIdLookupSchema = z.object({
    slug: z.string({
      error: issue => (issue.input === undefined ? 'Slug is required' : undefined),
    }),
  });

  server.post('/auth-api/oidc-id-lookup', async (req, res) => {
    if (await rateLimiter.isFastifyRouteRateLimited(req)) {
      return res.send({
        ok: false,
        title: 'Rate Limited',
        description: 'Please try again later.',
        status: 400,
      });
    }

    req.log.debug('Looking up OIDC integration ID');
    const inputResult = OIDCIdLookupSchema.safeParse(req.body);

    if (!inputResult.success) {
      req.log.debug('Invalid body sent. Failed to parse slug.');
      return res.status(400).send({
        ok: false,
        title: 'Invalid input',
        description: 'Failed to resolve SSO information due to invalid input.',
        status: 400,
      });
    }

    req.log.debug('Parsed slug (slug=%s)', inputResult.data.slug);

    const oidcId = await storage.getOIDCIntegrationIdForOrganizationSlug({
      slug: inputResult.data.slug,
    });

    if (!oidcId) {
      req.log.debug('No SSO integration found (slug=%s)', inputResult.data.slug);
      return res.status(404).send({
        ok: false,
        title: 'SSO integration not found',
        description: 'Your organization lacks an SSO integration or it does not exist.',
        status: 404,
      });
    }

    return res.status(200).send({
      ok: true,
      id: oidcId,
    });
  });

  const AccountLinkStatusQuerySchema = z.object({
    requestId: z.string(),
  });

  // Polled by the page that told the user a confirmation email was sent to the account owner.
  server.get('/auth-api/account-link-status', async (req, res) => {
    // A poll every 10 seconds stays well below the limit.
    if (await rateLimiter.isFastifyRouteRateLimited(req, 5 * 60, 120)) {
      return res.status(429).send({ status: 'RATE_LIMITED' });
    }

    const query = AccountLinkStatusQuerySchema.safeParse(req.query);
    if (!query.success) {
      return res.status(400).send({ status: 'INVALID_INPUT' });
    }

    const status = await accountLinking.getStatus({ requestId: query.data.requestId });
    return res.status(200).header('cache-control', 'no-store').send({ status });
  });

  server.route({
    url: '/auth-api/signout',
    method: 'POST',
    async handler(req, rep) {
      // Set before touching the database, so the browser forgets the tokens even if that fails.
      unsetAuthCookies(rep)
        .header('front-token', 'remove')
        .header('Access-Control-Expose-Headers', 'front-token');

      // The refresh token cookie is scoped to the refresh route and never sent here.
      const rawAccessToken = req.cookies?.['sAccessToken'];

      if (rawAccessToken) {
        let sessionHandle: string | null = null;
        try {
          // The session outlives its access tokens, so an expired one must still end it.
          sessionHandle = parseAccessToken(rawAccessToken, accessTokenKey.publicKey, {
            ignoreExpiration: true,
          }).sessionHandle;
        } catch (err) {
          req.log.debug('Sign out with an invalid access token. err=%s', String(err));
        }

        if (sessionHandle) {
          await supertokensStore.deleteSession(sessionHandle);
        }
      }

      return rep.send({
        status: 'OK',
      });
    },
  });

  server.route({
    url: '/auth-api/signup',
    method: 'POST',
    async handler(req, rep) {
      if (await rateLimiter.isFastifyRouteRateLimited(req)) {
        return rep.send({
          status: 'GENERAL_ERROR',
          message: 'Please try again later.',
        });
      }

      if (!env.auth.emailPasswordRegistration) {
        req.log.debug('Email and password sign up is disabled.');
        return rep.send({
          status: 'SIGN_UP_NOT_ALLOWED',
          reason: 'Signing up with email and password is disabled.',
        });
      }

      const parsedBody = SignUpBodyModel.safeParse(req.body);

      if (!parsedBody.success) {
        return rep.send(401);
      }

      const firstName =
        parsedBody.data.formFields.find(field => field.id === 'firstName')?.value ?? null;
      const lastName =
        parsedBody.data.formFields.find(field => field.id === 'lastName')?.value ?? null;
      const rawEmail = parsedBody.data.formFields.find(field => field.id === 'email')?.value ?? '';
      const password =
        parsedBody.data.formFields.find(field => field.id === 'password')?.value ?? '';

      const emailResult = z.email().toLowerCase().safeParse(rawEmail);

      // Verify email
      if (!emailResult.success) {
        return rep.send({
          status: 'GENERAL_ERROR',
          message: 'Invalid email provided.',
        });
      }

      // Lookup user
      let user = await supertokensStore.lookupEmailUserByEmail(rawEmail);

      if (user) {
        return rep.send({
          status: 'FIELD_ERROR',
          formFields: [
            {
              id: 'email',
              error: 'This email already exists. Please sign in instead.',
            },
          ],
        });
      }

      const result = await isNonOIDCSignUpAllowedForEmailAddress(emailResult.data, user);

      if (result.type === 'error') {
        recordSignInFailedAuditLog(req, {
          email: emailResult.data,
          method: 'emailpassword',
          reason: 'SSO_REQUIRED',
          oidcIntegration: null,
        });

        return rep.send({
          status: 'SIGN_UP_NOT_ALLOWED',
          reason: 'Please sign in through your organizations identity provider.',
        });
      }

      const passwordValidation = validatePassword(password);

      if (passwordValidation.status === 'INVALID') {
        return rep.send({
          status: 'FIELD_ERROR',
          formFields: [
            {
              id: 'password',
              error: passwordValidation.message,
            },
          ],
        });
      }

      // hash password
      const passwordHash = await hashPassword(password);

      // create user
      user = await supertokensStore.createEmailPasswordUser({
        email: emailResult.data,
        passwordHash,
      });

      const ensureUserResult = await storage.ensureUserExists({
        superTokensUserId: user.userId,
        email: emailResult.data,
        oidcIntegration: null,
        firstName,
        lastName,
        // The identity was just created, so its email address can not be verified yet.
        emailTrusted: false,
      });

      if (ensureUserResult.ok === false && ensureUserResult.pendingLink) {
        const linkRequestId = await requestIdentityLink(req, {
          pendingUser: ensureUserResult.pendingLink.user,
          identityId: user.userId,
          email: emailResult.data,
          method: 'emailpassword',
          oidcIntegration: null,
        });

        return rep.send({
          status: 'SIGN_UP_NOT_ALLOWED',
          reason: ACCOUNT_LINK_CONFIRMATION_REQUIRED_MESSAGE,
          linkRequestId,
        });
      }

      if (ensureUserResult.ok === false) {
        recordSignInFailedAuditLog(req, {
          email: emailResult.data,
          method: 'emailpassword',
          reason: 'NOT_ALLOWED',
          oidcIntegration: null,
        });

        return rep.send({
          status: 'SIGN_UP_NOT_ALLOWED',
          reason: 'Not allowed.',
        });
      }

      const { session, accessToken, refreshToken } = await createNewSession(
        supertokensStore,
        {
          hiveUser: ensureUserResult.user,
          oidcIntegrationId: null,
          superTokensUserId: user.userId,
        },
        {
          refreshTokenKey: secrets.refreshTokenKey,
          accessTokenKey,
        },
      );

      // Signing up creates a session, so it is recorded as a sign in.
      recordSignInSuccessAuditLog(req, {
        user: ensureUserResult.user,
        superTokensUserId: user.userId,
        method: 'emailpassword',
        oidcIntegration: null,
        providerVerifiedEmail: null,
        newUser: ensureUserResult.action === 'created',
      });

      const frontToken = createFrontToken({
        superTokensUserId: user.userId,
        accessToken,
      });

      return rep
        .setCookie('sRefreshToken', refreshToken, {
          httpOnly: true,
          secure: true,
          path: '/auth-api/session/refresh',
          sameSite: 'lax',
          expires: new Date(session.expiresAt),
        })
        .setCookie('sAccessToken', accessToken.token, {
          httpOnly: true,
          secure: true,
          path: '/',
          sameSite: 'lax',
          expires: new Date(session.expiresAt),
        })
        .header('front-token', frontToken)
        .header('access-control-expose-headers', 'front-token')
        .send({
          status: 'OK',
          user: {
            id: user.userId,
            isPrimaryUser: false,
            tenantIds: ['public'],
            timeJoined: user.timeJoined,
            emails: [user.email],
            phoneNumbers: [],
            thirdParty: [],
            loginMethods: [
              {
                tenantIds: ['public'],
                recipeUserId: user.userId,
                verified: false,
                timeJoined: user.timeJoined,
                recipeId: 'emailpassword',
                email: user.email,
              },
            ],
          },
        });
    },
  });

  server.route({
    url: '/auth-api/signin',
    method: 'POST',
    async handler(req, rep) {
      if (await rateLimiter.isFastifyRouteRateLimited(req)) {
        return rep.send({
          status: 'GENERAL_ERROR',
          message: 'Please try again later.',
        });
      }

      const parsedBody = SignInBodyModel.safeParse(req.body);

      if (!parsedBody.success) {
        return rep.send(401);
      }

      const email =
        parsedBody.data.formFields.find(field => field.id === 'email')?.value.toLowerCase() ?? '';
      const password =
        parsedBody.data.formFields.find(field => field.id === 'password')?.value ?? '';

      const user = await supertokensStore.findEmailPasswordUserByEmail(email);

      if (!user) {
        recordSignInFailedAuditLog(req, {
          email,
          method: 'emailpassword',
          reason: 'UNKNOWN_USER',
          oidcIntegration: null,
        });

        return rep.send({
          status: 'WRONG_CREDENTIALS_ERROR',
        });
      }

      const emailResult = await isNonOIDCSignUpAllowedForEmailAddress(email, user);

      if (emailResult.type === 'error') {
        recordSignInFailedAuditLog(req, {
          email,
          method: 'emailpassword',
          reason: 'SSO_REQUIRED',
          oidcIntegration: null,
        });

        return rep.send({
          status: 'SIGN_IN_NOT_ALLOWED',
          reason: 'Please sign in through your organizations identity provider.',
        });
      }

      const passwordMatch = await comparePassword(password, user.passwordHash);

      if (!passwordMatch) {
        recordSignInFailedAuditLog(req, {
          email,
          method: 'emailpassword',
          reason: 'INVALID_CREDENTIALS',
          oidcIntegration: null,
        });

        return rep.send({
          status: 'WRONG_CREDENTIALS_ERROR',
        });
      }

      const result = await storage.ensureUserExists({
        superTokensUserId: user.userId,
        email: user.email,
        oidcIntegration: null,
        // They are not available during sign in.
        firstName: null,
        lastName: null,
        emailTrusted: await isEmailPasswordIdentityEmailVerified(user.userId, user.email),
      });

      if (!result.ok && result.pendingLink) {
        const linkRequestId = await requestIdentityLink(req, {
          pendingUser: result.pendingLink.user,
          identityId: user.userId,
          email: user.email,
          method: 'emailpassword',
          oidcIntegration: null,
        });

        return rep.send({
          status: 'SIGN_IN_NOT_ALLOWED',
          reason: ACCOUNT_LINK_CONFIRMATION_REQUIRED_MESSAGE,
          linkRequestId,
        });
      }

      if (!result.ok) {
        recordSignInFailedAuditLog(req, {
          email,
          method: 'emailpassword',
          reason: 'NOT_ALLOWED',
          oidcIntegration: null,
        });

        return rep.send({
          status: 'SIGN_IN_NOT_ALLOWED',
          reason: result.reason,
        });
      }

      const { session, refreshToken, accessToken } = await createNewSession(
        supertokensStore,
        {
          hiveUser: result.user,
          oidcIntegrationId: null,
          superTokensUserId: user.userId,
        },
        {
          refreshTokenKey: secrets.refreshTokenKey,
          accessTokenKey,
        },
      );

      recordSignInSuccessAuditLog(req, {
        user: result.user,
        superTokensUserId: user.userId,
        method: 'emailpassword',
        oidcIntegration: null,
        providerVerifiedEmail: null,
        newUser: result.action === 'created',
      });

      const frontToken = createFrontToken({
        superTokensUserId: user.userId,
        accessToken,
      });

      return rep
        .setCookie('sRefreshToken', refreshToken, {
          httpOnly: true,
          secure: true,
          path: '/auth-api/session/refresh',
          sameSite: 'lax',
          expires: new Date(session.expiresAt),
        })
        .setCookie('sAccessToken', accessToken.token, {
          httpOnly: true,
          secure: true,
          path: '/',
          sameSite: 'lax',
          expires: new Date(session.expiresAt),
        })
        .header('front-token', frontToken)
        .header('access-control-expose-headers', 'front-token')
        .send({
          status: 'OK',
          user: {
            id: user.userId,
            isPrimaryUser: false,
            tenantIds: ['public'],
            timeJoined: user.timeJoined,
            emails: [user.email],
            phoneNumbers: [],
            thirdParty: [],
            loginMethods: [
              {
                tenantIds: ['public'],
                recipeUserId: user.userId,
                verified: false,
                timeJoined: user.timeJoined,
                recipeId: 'emailpassword',
                email: user.email,
              },
            ],
          },
        });
    },
  });

  server.route({
    url: '/auth-api/user/password/reset/token',
    method: 'POST',
    async handler(req, rep) {
      if (await rateLimiter.isFastifyRouteRateLimited(req)) {
        return rep.send({
          status: 'GENERAL_ERROR',
          message: 'Please try again later.',
        });
      }

      const parsedBody = UserPasswordResetTokenBodyModel.safeParse(req.body);

      if (!parsedBody.success) {
        return rep.send(401);
      }

      const email =
        parsedBody.data.formFields.find(field => field.id === 'email')?.value.toLowerCase() ?? '';

      const user = await supertokensStore.findEmailPasswordUserByEmail(email);

      if (!user) {
        req.log.debug('User not found via email.');
        return rep.send({
          status: 'OK',
        });
      }

      const token = getPasswordResetHash();

      await supertokensStore.createEmailPasswordResetToken({
        user,
        token: sha256(token),
        expiresAt: Date.now() + PASSWORD_RESET_LINK_VALID_MINUTES * 60 * 1000,
      });

      const passwordResetLink = new URL(env.hiveServices.webApp.url);
      passwordResetLink.pathname = '/auth/reset-password';
      passwordResetLink.searchParams.set('rid', 'thirdpartyemailpassword');
      passwordResetLink.searchParams.set('tenantId', 'public');
      passwordResetLink.searchParams.set('token', token);

      await taskScheduler.scheduleTask(PasswordResetTask, {
        user: {
          id: 'noop',
          email: user.email,
        },
        passwordResetLink: passwordResetLink.toString(),
      });

      return rep.status(200).send({
        status: 'OK',
      });
    },
  });

  server.route({
    url: '/auth-api/user/password/reset',
    method: 'POST',
    async handler(req, rep) {
      if (await rateLimiter.isFastifyRouteRateLimited(req)) {
        return rep.send({
          status: 'GENERAL_ERROR',
          message: 'Please try again later.',
        });
      }

      const parsedBody = UserPasswordResetBodyModel.safeParse(req.body);

      if (!parsedBody.success) {
        return rep.status(401).send();
      }

      const newPassword =
        parsedBody.data.formFields.find(field => field.id === 'password')?.value ?? '';

      const passwordValidation = validatePassword(newPassword);

      if (passwordValidation.status === 'INVALID') {
        return rep.send({
          status: 'FIELD_ERROR',
          formFields: [
            {
              id: 'password',
              error: passwordValidation.message,
            },
          ],
        });
      }

      const token = sha256(parsedBody.data.token);
      const newPasswordHash = await hashPassword(newPassword);

      const result = await supertokensStore.updateEmailPasswordBasedOnResetToken({
        token,
        newPasswordHash,
      });

      if (!result) {
        return rep.send({
          status: 'RESET_PASSWORD_INVALID_TOKEN_ERROR',
        });
      }

      return rep.send({
        status: 'OK',
      });
    },
  });

  server.route({
    url: '/auth-api/session/refresh',
    method: 'POST',
    async handler(req, rep) {
      if (await rateLimiter.isFastifyRouteRateLimited(req)) {
        return rep.status(401).send();
      }

      const refreshToken = req.cookies?.['sRefreshToken'] ?? null;

      if (!refreshToken) {
        req.log.debug('No refresh token provided.');
        return rep.status(404).send();
      }

      const parseResult = await parseRefreshToken(refreshToken, secrets.refreshTokenKey);

      if (parseResult.type === 'error') {
        req.log.debug('Wrong refresh token version provided. err=%s', parseResult.code);
        return unsetAuthCookies(rep).status(404).send();
      }

      const { payload } = parseResult;

      // 1. lookup refresh token based on hash and check if it is invalid or rejected
      const session = await supertokensStore.getSessionInfo(payload.sessionHandle);

      if (!session) {
        req.log.debug('The referenced session does not exist.');
        return unsetAuthCookies(rep).status(404).send();
      }

      if (session.expiresAt < Date.now()) {
        req.log.debug('The session has expired.');
        await supertokensStore.deleteSession(session.sessionHandle);
        return unsetAuthCookies(rep).status(404).send();
      }

      // Sessions created before the first refresh token had a parent. They expire a week after
      // sign-in, after that this check can be replaced with rejecting tokens without a parent.
      if (
        !payload.parentRefreshTokenHash1 &&
        sha256(sha256(refreshToken)) !== session.refreshTokenHash2
      ) {
        req.log.debug('The refreshTokenHash2 does not match (first refresh).');
        await supertokensStore.deleteSession(session.sessionHandle);
        return unsetAuthCookies(rep).status(404).send();
      }

      if (
        payload.parentRefreshTokenHash1 &&
        session.refreshTokenHash2 !== sha256(payload.parentRefreshTokenHash1)
      ) {
        req.log.debug('The refreshTokenHash2 does not match.');
        await supertokensStore.deleteSession(session.sessionHandle);
        return unsetAuthCookies(rep).status(404).send();
      }

      // 2. create a new refresh token
      const parentTokenHash = sha256(refreshToken);

      const newRefreshToken = createRefreshToken(
        {
          sessionHandle: session.sessionHandle,
          userId: session.userId,
          parentRefreshTokenHash1: sha256(refreshToken),
        },
        secrets.refreshTokenKey,
      );

      // 2,5. store new parentTokenHash in DB
      const updatedSession = await supertokensStore.updateSessionRefreshHash(
        session.sessionHandle,
        session.refreshTokenHash2,
        sha256(parentTokenHash),
      );

      if (!updatedSession) {
        req.log.debug(
          'The session has expired (another refresh for the same access token was completed, while this request was in flight).',
        );
        await supertokensStore.deleteSession(session.sessionHandle);
        return unsetAuthCookies(rep).status(404).send();
      }

      // 3. create a new access token
      const accessToken = createAccessToken(
        {
          sub: session.userId,
          sessionHandle: session.sessionHandle,
          sessionData: JSON.parse(session.sessionData),
          refreshTokenHash1: sha256(newRefreshToken),
          parentRefreshTokenHash1: parentTokenHash,
        },
        accessTokenKey,
      );

      const frontToken = createFrontToken({
        superTokensUserId: session.userId,
        accessToken,
      });

      return rep
        .setCookie('sRefreshToken', newRefreshToken, {
          httpOnly: true,
          secure: true,
          path: '/auth-api/session/refresh',
          sameSite: 'lax',
          expires: new Date(session.expiresAt),
        })
        .setCookie('sAccessToken', accessToken.token, {
          httpOnly: true,
          secure: true,
          path: '/',
          sameSite: 'lax',
          expires: new Date(session.expiresAt),
        })
        .header('front-token', frontToken)
        .header('access-control-expose-headers', 'front-token')
        .send();
    },
  });

  server.route({
    url: '/auth-api/authorisationurl',
    method: 'GET',
    async handler(req, rep) {
      if (await rateLimiter.isFastifyRouteRateLimited(req)) {
        return rep.send({
          status: 'GENERAL_ERROR',
          message: 'Please try again later.',
        });
      }
      const query = AuthorisationurlQueryParamsModel.safeParse(req.query);

      if (!query.success) {
        req.log.debug('Invalid input provided.');
        return rep.status(200).send({
          status: 'GENERAL_ERROR',
          message: 'Something went wrong.',
        });
      }

      if (query.data.thirdPartyId === 'github') {
        if (!env.auth.github) {
          req.log.debug('The github provider is not enabled.');
          return rep.status(200).send({
            status: 'GENERAL_ERROR',
            message: 'Method not supported.',
          });
        }

        const pkceVerifier = oidClient.randomPKCECodeVerifier();
        const codeChallenge = await oidClient.calculatePKCECodeChallenge(pkceVerifier);

        const redirectUrl = new URL(env.hiveServices.webApp.url);
        redirectUrl.pathname = '/auth/callback/github';
        const authorizeUrl = new URL('https://github.com/login/oauth/authorize');
        authorizeUrl.searchParams.set('client_id', env.auth.github.clientId);
        authorizeUrl.searchParams.set('redirect_uri', redirectUrl.toString());
        authorizeUrl.searchParams.set('scope', ['read:user', 'user:email'].join(' '));
        authorizeUrl.searchParams.set('code_challenge', codeChallenge);
        authorizeUrl.searchParams.set('code_challenge_method', 'S256');

        const state = await oauthCache.put({
          method: 'github',
          oidIntegrationId: null,
          pkceVerifier,
        });
        authorizeUrl.searchParams.set('state', state);

        return rep.send({
          status: 'OK',
          urlWithQueryParams: authorizeUrl.toString(),
        });
      }
      if (query.data.thirdPartyId === 'google') {
        if (!env.auth.google) {
          req.log.debug('The google provider is not enabled.');
          return rep.status(200).send({
            status: 'GENERAL_ERROR',
            message: 'Method not supported.',
          });
        }

        const pkceVerifier = oidClient.randomPKCECodeVerifier();
        const codeChallenge = await oidClient.calculatePKCECodeChallenge(pkceVerifier);

        const redirectUrl = new URL(env.hiveServices.webApp.url);
        redirectUrl.pathname = '/auth/callback/google';
        const authorizeUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
        authorizeUrl.searchParams.set('client_id', env.auth.google.clientId);
        authorizeUrl.searchParams.set('redirect_uri', redirectUrl.toString());
        authorizeUrl.searchParams.set('response_type', 'code');
        authorizeUrl.searchParams.set(
          'scope',
          [
            'https://www.googleapis.com/auth/userinfo.email',
            'https://www.googleapis.com/auth/userinfo.profile',
            'openid',
          ].join(' '),
        );
        authorizeUrl.searchParams.set('code_challenge', codeChallenge);
        authorizeUrl.searchParams.set('code_challenge_method', 'S256');

        const state = await oauthCache.put({
          method: 'google',
          oidIntegrationId: null,
          pkceVerifier,
        });
        authorizeUrl.searchParams.set('state', state);

        return rep.send({
          status: 'OK',
          urlWithQueryParams: authorizeUrl.toString(),
        });
      }
      if (query.data.thirdPartyId === 'okta') {
        if (!env.auth.okta) {
          req.log.debug('The okta provider is not enabled.');
          return rep.status(200).send({
            status: 'GENERAL_ERROR',
            message: 'Method not supported.',
          });
        }

        const pkceVerifier = oidClient.randomPKCECodeVerifier();
        const codeChallenge = await oidClient.calculatePKCECodeChallenge(pkceVerifier);

        const redirectUrl = new URL(env.hiveServices.webApp.url);
        redirectUrl.pathname = '/auth/callback/okta';
        const authorizeUrl = new URL(env.auth.okta.endpoint);
        authorizeUrl.pathname = '/oauth2/v1/authorize';

        authorizeUrl.searchParams.set('client_id', env.auth.okta.clientId);
        authorizeUrl.searchParams.set('redirect_uri', redirectUrl.toString());
        authorizeUrl.searchParams.set('response_type', 'code');
        authorizeUrl.searchParams.set(
          'scope',
          ['openid', 'email', 'profile', 'okta.users.read.self'].join(' '),
        );
        authorizeUrl.searchParams.set('code_challenge', codeChallenge);
        authorizeUrl.searchParams.set('code_challenge_method', 'S256');

        const state = await oauthCache.put({
          method: 'okta',
          oidIntegrationId: null,
          pkceVerifier,
        });
        authorizeUrl.searchParams.set('state', state);

        return rep.send({
          status: 'OK',
          urlWithQueryParams: authorizeUrl.toString(),
        });
      }
      if (query.data.thirdPartyId === 'oidc') {
        if (!query.data.oidc_id) {
          req.log.debug('Missing oidc_id parameter.');
          return rep.status(200).send({
            status: 'GENERAL_ERROR',
            message: 'Something went wrong.',
          });
        }

        if (!z.uuid().safeParse(query.data.oidc_id).success) {
          return rep.status(200).send({
            status: 'GENERAL_ERROR',
            message: 'Something went wrong. Please try again',
          });
        }

        const oidcIntegration = await storage.getOIDCIntegrationById({
          oidcIntegrationId: query.data.oidc_id,
        });

        if (!oidcIntegration) {
          return rep.status(200).send({
            status: 'GENERAL_ERROR',
            message: 'Something went wrong. Please try again',
          });
        }

        const scopes = new Set(['openid', 'email', ...oidcIntegration.additionalScopes]);

        const useFederation =
          workloadIdentityFederation !== null &&
          (env.oidcWorkloadFederation?.organizationIds.includes(
            oidcIntegration.linkedOrganizationId,
          ) ??
            false);

        const oidClientConfig = new oidClient.Configuration(
          {
            issuer: 'noop',
            authorization_endpoint: oidcIntegration.authorizationEndpoint,
            userinfo_endpoint: oidcIntegration.userinfoEndpoint,
            token_endpoint: oidcIntegration.tokenEndpoint,
          },
          oidcIntegration.clientId,
          useFederation
            ? undefined
            : {
                client_secret: crypto.decrypt(oidcIntegration.encryptedClientSecret),
              },
        );
        oidClient.allowInsecureRequests(oidClientConfig);

        const redirect_uri = new URL(env.hiveServices.webApp.url);
        redirect_uri.pathname = '/auth/callback/oidc';

        const pkceVerifier = oidClient.randomPKCECodeVerifier();
        const codeChallenge = await oidClient.calculatePKCECodeChallenge(pkceVerifier);

        let parameters: Record<string, string> = {
          redirect_uri: redirect_uri.toString(),
          scope: Array.from(scopes).join(' '),
          code_challenge: codeChallenge,
          code_challenge_method: 'S256',
        };

        let redirectTo = oidClient.buildAuthorizationUrl(oidClientConfig, parameters);
        const state = await oauthCache.put({
          method: 'oidc',
          oidIntegrationId: oidcIntegration.id,
          pkceVerifier,
        });
        redirectTo.searchParams.set('state', state);

        broadcastLog(
          oidcIntegration.id,
          `redirect client to oauth provider ${redirectTo.toString()}`,
        );

        return rep.send({
          status: 'OK',
          urlWithQueryParams: redirectTo.toString(),
        });
      }

      req.log.debug('unknown login method %s', query.data.thirdPartyId);
      return rep.status(200).send({
        status: 'GENERAL_ERROR',
        message: 'Something went wrong.',
      });
    },
  });

  server.route({
    url: '/auth-api/signinup',
    method: 'POST',
    async handler(req, rep) {
      if (await rateLimiter.isFastifyRouteRateLimited(req)) {
        return rep.send({
          status: 'GENERAL_ERROR',
          message: 'Please try again later.',
        });
      }

      const parsedBody = ThirdPartySigninupModel.safeParse(req.body);

      if (!parsedBody.success) {
        req.log.debug('Invalid body provided.');
        return rep.status(200).send({
          status: 'SIGN_IN_UP_NOT_ALLOWED',
          reason: 'Please try again.',
        });
      }

      let supertokensUser: EmailPasswordOrThirdPartyUser;
      let hiveUser: User;
      let oidcIntegration: OIDCIntegration | null = null;
      /** Email address verified by the identity provider. Only used for audit log attribution. */
      let providerVerifiedEmail: string | null = null;
      let newUser = false;

      if (parsedBody.data.thirdPartyId === 'github') {
        if (!env.auth.github) {
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'GitHub sign in is not allowed.',
          });
        }

        const state = parsedBody.data.redirectURIInfo.redirectURIQueryParams.state ?? '';

        const cacheRecord = await oauthCache.get(state);

        if (cacheRecord?.method !== 'github') {
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Please try again.',
          });
        }

        const accessTokenUrl = new URL('https://github.com/login/oauth/access_token');

        const AccessTokenResponseBodyModel = z.object({
          access_token: z.string(),
          scope: z.string(),
        });

        const accessTokenResponse = await oauthFetch(accessTokenUrl.toString(), {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            accept: 'application/json',
          },
          body: JSON.stringify({
            client_id: env.auth.github.clientId,
            client_secret: env.auth.github.clientSecret,
            code: parsedBody.data.redirectURIInfo.redirectURIQueryParams.code,
            redirect_uri: parsedBody.data.redirectURIInfo.redirectURIOnProviderDashboard,
            code_verifier: cacheRecord.pkceVerifier,
          }),
        });

        if (accessTokenResponse.status !== 200) {
          req.log.debug('Received invalid response status from github.');
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Something went wrong.',
          });
        }

        const accessTokenBody = await accessTokenResponse
          .json()
          .then(res => AccessTokenResponseBodyModel.parse(res));

        const UserInfoResponseModel = z.object({
          id: z.number(),
        });

        const userInfoResponse = await oauthFetch('https://api.github.com/user', {
          method: 'GET',
          headers: {
            accept: 'application/vnd.github+json',
            'x-gitHub-api-version': '2022-11-28',
            authorization: `Bearer ${accessTokenBody.access_token}`,
          },
        });

        if (userInfoResponse.status !== 200) {
          req.log.debug('Received invalid response status from github user lookup.');
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Something went wrong.',
          });
        }

        const userInfoBody = await userInfoResponse
          .json()
          .then(res => UserInfoResponseModel.parse(res));

        const EmailsBodyModel = z.array(
          z.object({
            email: z.string(),
            verified: z.boolean(),
            primary: z.boolean(),
          }),
        );

        let user = await supertokensStore.findThirdPartyUser({
          thirdPartyId: 'github',
          thirdPartyUserId: String(userInfoBody.id),
        });

        const emailsResponse = await oauthFetch('https://api.github.com/user/emails', {
          method: 'GET',
          headers: {
            accept: 'application/vnd.github+json',
            'x-gitHub-api-version': '2022-11-28',
            authorization: `Bearer ${accessTokenBody.access_token}`,
          },
        });

        if (emailsResponse.status !== 200) {
          req.log.debug('Received invalid response status from github email lookup.');
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Something went wrong.',
          });
        }

        const emailsBody = await emailsResponse.json().then(res => EmailsBodyModel.parse(res));

        const email = emailsBody.find(email => email.primary) ?? null;

        if (!email) {
          req.log.debug('Failed to find primary email address from GitHub API.');
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Something went wrong.',
          });
        }

        const emailResult = await isNonOIDCSignUpAllowedForEmailAddress(email.email, user);

        if (emailResult.type === 'error') {
          recordSignInFailedAuditLog(req, {
            email: email.email,
            method: 'github',
            reason: 'SSO_REQUIRED',
            oidcIntegration: null,
          });

          return rep.send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Please sign in through your organizations identity provider.',
          });
        }

        if (!user) {
          user = await supertokensStore.createThirdPartyUser({
            email: email?.email,
            thirdPartyId: 'github',
            thirdPartyUserId: String(userInfoBody.id),
          });
        }

        const ensureUserExists = await storage.ensureUserExists({
          superTokensUserId: user.userId,
          email: user.email,
          firstName: null,
          lastName: null,
          oidcIntegration: null,
          // GitHub reports whether the (primary) email address is verified
          emailTrusted: email.verified && email.email.toLowerCase() === user.email.toLowerCase(),
        });

        if (!ensureUserExists.ok && ensureUserExists.pendingLink) {
          const linkRequestId = await requestIdentityLink(req, {
            pendingUser: ensureUserExists.pendingLink.user,
            identityId: user.userId,
            email: user.email,
            method: 'github',
            oidcIntegration: null,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: ACCOUNT_LINK_CONFIRMATION_REQUIRED_MESSAGE,
            linkRequestId,
          });
        }

        if (!ensureUserExists.ok) {
          recordSignInFailedAuditLog(req, {
            email: user.email,
            method: 'github',
            reason: 'NOT_ALLOWED',
            oidcIntegration: null,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in not allowed.',
          });
        }

        supertokensUser = user;
        hiveUser = ensureUserExists.user;
        newUser = ensureUserExists.action === 'created';
        providerVerifiedEmail = email.verified ? email.email : null;
      } else if (parsedBody.data.thirdPartyId === 'google') {
        if (!env.auth.google) {
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'GitHub sign in is not allowed.',
          });
        }

        const state = parsedBody.data.redirectURIInfo.redirectURIQueryParams.state ?? '';

        const cacheRecord = await oauthCache.get(state);

        if (cacheRecord?.method !== 'google') {
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Please try again.',
          });
        }

        const accessTokenUrl = new URL('https://oauth2.googleapis.com/token');

        const AccessTokenResponseBodyModel = z.object({
          access_token: z.string(),
          scope: z.string(),
        });

        const accessTokenResponse = await oauthFetch(accessTokenUrl.toString(), {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            accept: 'application/json',
          },
          body: JSON.stringify({
            grant_type: 'authorization_code',
            client_id: env.auth.google.clientId,
            client_secret: env.auth.google.clientSecret,
            code: parsedBody.data.redirectURIInfo.redirectURIQueryParams.code,
            redirect_uri: parsedBody.data.redirectURIInfo.redirectURIOnProviderDashboard,
            code_verifier: cacheRecord.pkceVerifier,
          }),
        });

        if (accessTokenResponse.status !== 200) {
          req.log.debug(
            'Received invalid response status from google. %s',
            await accessTokenResponse.text(),
          );
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Something went wrong.',
          });
        }

        const accessTokenBody = await accessTokenResponse
          .json()
          .then(res => AccessTokenResponseBodyModel.parse(res));

        const UserInfoBodyModel = z.object({
          sub: z.string(),
          email: z.string(),
          email_verified: z.boolean().optional(),
        });

        const userInfoResponse = await oauthFetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          method: 'GET',
          headers: {
            accept: 'application/json',
            authorization: `Bearer ${accessTokenBody.access_token}`,
          },
        });

        if (userInfoResponse.status !== 200) {
          req.log.debug('Received invalid response status from google user info endpoint.');
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Something went wrong.',
          });
        }

        const userInfo = await userInfoResponse.json().then(UserInfoBodyModel.parse);

        let user = await supertokensStore.findThirdPartyUser({
          thirdPartyId: 'google',
          thirdPartyUserId: String(userInfo.sub),
        });

        const emailResult = await isNonOIDCSignUpAllowedForEmailAddress(userInfo.email, user);

        if (emailResult.type === 'error') {
          recordSignInFailedAuditLog(req, {
            email: userInfo.email,
            method: 'google',
            reason: 'SSO_REQUIRED',
            oidcIntegration: null,
          });

          return rep.send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Please sign in through your organizations identity provider.',
          });
        }

        if (!user) {
          user = await supertokensStore.createThirdPartyUser({
            thirdPartyId: 'google',
            thirdPartyUserId: userInfo.sub,
            email: userInfo.email,
          });
        }

        const ensureUserExists = await storage.ensureUserExists({
          superTokensUserId: user.userId,
          email: user.email,
          firstName: null,
          lastName: null,
          oidcIntegration: null,
          emailTrusted:
            userInfo.email_verified === true &&
            userInfo.email.toLowerCase() === user.email.toLowerCase(),
        });

        if (!ensureUserExists.ok && ensureUserExists.pendingLink) {
          const linkRequestId = await requestIdentityLink(req, {
            pendingUser: ensureUserExists.pendingLink.user,
            identityId: user.userId,
            email: user.email,
            method: 'google',
            oidcIntegration: null,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: ACCOUNT_LINK_CONFIRMATION_REQUIRED_MESSAGE,
            linkRequestId,
          });
        }

        if (!ensureUserExists.ok) {
          recordSignInFailedAuditLog(req, {
            email: user.email,
            method: 'google',
            reason: 'NOT_ALLOWED',
            oidcIntegration: null,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in not allowed.',
          });
        }

        supertokensUser = user;
        hiveUser = ensureUserExists.user;
        newUser = ensureUserExists.action === 'created';
        providerVerifiedEmail = userInfo.email_verified === true ? userInfo.email : null;
      } else if (parsedBody.data.thirdPartyId === 'okta') {
        if (!env.auth.okta) {
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Okta sign in is not allowed.',
          });
        }

        const state = parsedBody.data.redirectURIInfo.redirectURIQueryParams.state ?? '';

        const cacheRecord = await oauthCache.get(state);

        if (cacheRecord?.method !== 'okta') {
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Please try again.',
          });
        }

        const current_url = new URL(env.hiveServices.webApp.url);
        current_url.pathname = '/auth/callback/okta';

        const GrantResponseModel = z.object({
          access_token: z.string(),
        });

        const grantResponse = await oauthFetch(env.auth.okta.endpoint + '/oauth2/v1/token', {
          method: 'POST',
          headers: {
            'content-type': 'application/x-www-form-urlencoded',
            accept: 'application/json',
          },
          body: new URLSearchParams({
            grant_type: 'authorization_code',
            code_verifier: cacheRecord.pkceVerifier,
            code: parsedBody.data.redirectURIInfo.redirectURIQueryParams.code ?? '',
            redirect_uri: current_url.toString(),
            client_id: env.auth.okta.clientId,
            client_secret: env.auth.okta.clientSecret,
          }),
        });

        if (grantResponse.status != 200) {
          req.log.debug(
            'received non 200 status from token endpoint %d %s',
            grantResponse.status,
            await grantResponse.text(),
          );
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        const grantResponseRaw = await grantResponse.text();
        const grantResponseJSON = parseJSONSafe(grantResponseRaw);

        if (grantResponseJSON.type === 'error') {
          req.log.debug('received malformed json body from token endpoint');
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        const grantBodyResult = GrantResponseModel.safeParse(grantResponseJSON.data);

        if (!grantBodyResult.success) {
          req.log.debug('received invalid json body from token endpoint');
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        const accessToken = grantBodyResult.data.access_token;

        const response = await oauthFetch(`${env.auth.okta.endpoint}/api/v1/users/me`, {
          method: 'GET',
          headers: {
            'content-type': 'application/json',
            accept: 'application/json',
            authorization: `Bearer ${accessToken}`,
          },
        });

        if (response.status !== 200) {
          throw new Error(`Unexpected status code from Okta API: ${response.status}`);
        }

        const OktaProfileModel = z.object({
          id: z.string(),
          profile: z.object({
            email: z.string(),
          }),
        });

        const json = await response.json();
        const profile = OktaProfileModel.parse(json);

        let user = await supertokensStore.findThirdPartyUser({
          thirdPartyId: 'okta',
          thirdPartyUserId: profile.id,
        });

        const emailResult = await isNonOIDCSignUpAllowedForEmailAddress(
          profile.profile.email,
          user,
        );

        if (emailResult.type === 'error') {
          recordSignInFailedAuditLog(req, {
            email: profile.profile.email,
            method: 'okta',
            reason: 'SSO_REQUIRED',
            oidcIntegration: null,
          });

          return rep.send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Please sign in through your organizations identity provider.',
          });
        }

        if (!user) {
          user = await supertokensStore.createThirdPartyUser({
            email: profile.profile.email,
            thirdPartyId: 'okta',
            thirdPartyUserId: profile.id,
          });
        }

        const ensureUserExists = await storage.ensureUserExists({
          superTokensUserId: user.userId,
          email: user.email,
          firstName: null,
          lastName: null,
          oidcIntegration: null,
          // The Okta integration is configured by the operator of this Hive instance.
          emailTrusted: true,
        });

        if (!ensureUserExists.ok && ensureUserExists.pendingLink) {
          const linkRequestId = await requestIdentityLink(req, {
            pendingUser: ensureUserExists.pendingLink.user,
            identityId: user.userId,
            email: user.email,
            method: 'okta',
            oidcIntegration: null,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: ACCOUNT_LINK_CONFIRMATION_REQUIRED_MESSAGE,
            linkRequestId,
          });
        }

        if (!ensureUserExists.ok) {
          recordSignInFailedAuditLog(req, {
            email: user.email,
            method: 'okta',
            reason: 'NOT_ALLOWED',
            oidcIntegration: null,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in not allowed.',
          });
        }

        supertokensUser = user;
        hiveUser = ensureUserExists.user;
        newUser = ensureUserExists.action === 'created';
        // `providerVerifiedEmail` is intentionally left `null`: the Okta users API does not report
        // whether the email address is verified, so the sign in is recorded without an actor.
        // We plan to remove Okta login support in the future, so this is not worth further effort.
      } else if (parsedBody.data.thirdPartyId === 'oidc') {
        req.log.debug('perform oidc signinup flow');
        // for backwards-compatibility purposes we support the case where the frontend modifies the state to append the oidc id
        const [state] = (parsedBody.data.redirectURIInfo.redirectURIQueryParams.state ?? '').split(
          '--',
        );

        const cacheRecord = await oauthCache.get(state);

        if (cacheRecord?.method !== 'oidc') {
          req.log.debug('failed looking up pending oauth cache record.');
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Please try again.',
          });
        }

        oidcIntegration = await storage.getOIDCIntegrationById({
          oidcIntegrationId: cacheRecord.oidIntegrationId,
        });

        if (!oidcIntegration) {
          req.log.debug('The oidc integration does not exist.');
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Please try again.',
          });
        }

        const current_url = new URL(env.hiveServices.webApp.url);
        current_url.pathname = '/auth/callback/oidc';

        req.log.debug(
          'attempt exchanging auth code for auth token (endpoint=%s)',
          oidcIntegration.tokenEndpoint,
        );

        broadcastLog(
          oidcIntegration.id,
          `attempt exchanging auth code for auth token on endpoint '${oidcIntegration.tokenEndpoint}'.`,
        );

        const GrantResponseModel = z.object({
          access_token: z.string(),
        });

        const useFederationForExchange =
          workloadIdentityFederation !== null &&
          (env.oidcWorkloadFederation?.organizationIds.includes(
            oidcIntegration.linkedOrganizationId,
          ) ??
            false);

        const grantParams: Record<string, string> = {
          grant_type: 'authorization_code',
          code_verifier: cacheRecord.pkceVerifier,
          code: parsedBody.data.redirectURIInfo.redirectURIQueryParams.code ?? '',
          redirect_uri: current_url.toString(),
          client_id: oidcIntegration.clientId,
        };

        if (useFederationForExchange) {
          // Workload Identity Federation: use client_assertion with the cached federated token
          const federatedToken = workloadIdentityFederation?.getToken() ?? null;
          if (!federatedToken) {
            req.log.error(
              'Workload identity federation is not configured or the token is not yet available',
            );

            recordSignInFailedAuditLog(req, {
              email: null,
              method: 'oidc',
              reason: 'IDENTITY_PROVIDER_ERROR',
              oidcIntegration: oidcIntegration,
            });

            return rep.status(200).send({
              status: 'SIGN_IN_UP_NOT_ALLOWED',
              reason: 'Sign in failed. Please contact your organization administrator.',
            });
          }

          grantParams['client_assertion_type'] =
            'urn:ietf:params:oauth:client-assertion-type:jwt-bearer';
          grantParams['client_assertion'] = federatedToken;
        } else {
          grantParams['client_secret'] = crypto.decrypt(oidcIntegration.encryptedClientSecret);
        }

        const grantResponse = await oidcFetch(oidcIntegration.tokenEndpoint, {
          method: 'POST',
          headers: {
            'content-type': 'application/x-www-form-urlencoded',
            accept: 'application/json',
          },
          body: new URLSearchParams(grantParams),
        }).catch(error => {
          if (!(error instanceof OIDCRequestError)) {
            throw error;
          }

          invariant(oidcIntegration);

          req.log.debug('failed calling the token endpoint: %s', error.message);
          broadcastLog(
            oidcIntegration.id,
            `failed calling your token endpoint '${oidcIntegration.tokenEndpoint}'. ${error.message}`,
          );

          recordSignInFailedAuditLog(req, {
            email: null,
            method: 'oidc',
            reason: 'IDENTITY_PROVIDER_ERROR',
            oidcIntegration,
          });

          return null;
        });

        if (!grantResponse) {
          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        if (grantResponse.status != 200) {
          req.log.debug('received non 200 status from token endpoint %d', grantResponse.status);
          broadcastLog(
            oidcIntegration.id,
            `an unexpected error occurred while calling your token endoint '${oidcIntegration.tokenEndpoint}'. HTTP Status: ${grantResponse.status}. ${describeTokenErrorBody(grantResponse.body)}.`,
          );

          recordSignInFailedAuditLog(req, {
            email: null,
            method: 'oidc',
            reason: 'IDENTITY_PROVIDER_ERROR',
            oidcIntegration,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        const grantResponseJSON = parseJSONSafe(grantResponse.body);

        if (grantResponseJSON.type === 'error') {
          req.log.debug('received malformed json body from token endpoint');

          broadcastLog(
            oidcIntegration.id,
            `unexpected body received from the token endpoint '${oidcIntegration.tokenEndpoint}'. Failed parsing JSON. HTTP Status: ${grantResponse.status}.'`,
          );

          recordSignInFailedAuditLog(req, {
            email: null,
            method: 'oidc',
            reason: 'IDENTITY_PROVIDER_ERROR',
            oidcIntegration: oidcIntegration,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        const grantBodyResult = GrantResponseModel.safeParse(grantResponseJSON.data);

        if (!grantBodyResult.success) {
          req.log.debug('received invalid json body from token endpoint');
          broadcastLog(
            oidcIntegration.id,
            `the response from your token endpoint '${oidcIntegration.tokenEndpoint}' did not contain a 'access_token' property.`,
          );

          recordSignInFailedAuditLog(req, {
            email: null,
            method: 'oidc',
            reason: 'IDENTITY_PROVIDER_ERROR',
            oidcIntegration: oidcIntegration,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        const codeGrantAccessToken = grantBodyResult.data.access_token;
        req.log.debug('successfully exchanged code for access token ');
        req.log.debug('attempt fetching user info');

        let userInfoResponse: OIDCResponse;
        try {
          userInfoResponse = await oidcFetch(oidcIntegration.userinfoEndpoint, {
            method: 'GET',
            headers: {
              authorization: `Bearer ${codeGrantAccessToken}`,
            },
          });
        } catch (error) {
          if (!(error instanceof OIDCRequestError)) {
            throw error;
          }

          req.log.debug('failed calling the user info endpoint: %s', error.message);
          broadcastLog(
            oidcIntegration.id,
            `failed calling your user info endpoint '${oidcIntegration.userinfoEndpoint}'. ${error.message}`,
          );

          recordSignInFailedAuditLog(req, {
            email: null,
            method: 'oidc',
            reason: 'IDENTITY_PROVIDER_ERROR',
            oidcIntegration: oidcIntegration,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        if (userInfoResponse.status != 200) {
          req.log.debug(
            'received invalid status from user info endpoint %d',
            userInfoResponse.status,
          );
          broadcastLog(
            oidcIntegration.id,
            `an unexpected error occurred while calling the user info endoint '${oidcIntegration.userinfoEndpoint}'. HTTP Status: ${userInfoResponse.status}. ${describeUserInfoBody(userInfoResponse.body)}.`,
          );

          recordSignInFailedAuditLog(req, {
            email: null,
            method: 'oidc',
            reason: 'IDENTITY_PROVIDER_ERROR',
            oidcIntegration: oidcIntegration,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        const userInfoBodyJSON = parseJSONSafe(userInfoResponse.body);

        if (userInfoBodyJSON.type === 'error') {
          req.log.debug('received malformed JSON body from user info endpoint');
          broadcastLog(
            oidcIntegration.id,
            `unexpected body received from the user info endpoint '${oidcIntegration.userinfoEndpoint}'. Failed parsing JSON. HTTP Status: ${userInfoResponse.status}. ${describeUserInfoBody(userInfoResponse.body)}.`,
          );

          recordSignInFailedAuditLog(req, {
            email: null,
            method: 'oidc',
            reason: 'IDENTITY_PROVIDER_ERROR',
            oidcIntegration: oidcIntegration,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        const userInfoBody = z.record(z.string(), z.unknown()).safeParse(userInfoBodyJSON.data);

        if (!userInfoBody.success) {
          req.log.debug('received invalid JSON body from user info endpoint');
          broadcastLog(
            oidcIntegration.id,
            `unexpected body received from the user info endpoint '${oidcIntegration.userinfoEndpoint}'.` +
              ` Expected '${oidcIntegration.userIdClaim}' and 'email' grant.` +
              ` HTTP Status: ${userInfoResponse.status}. ${describeUserInfoBody(userInfoResponse.body)}.`,
          );

          recordSignInFailedAuditLog(req, {
            email: null,
            method: 'oidc',
            reason: 'IDENTITY_PROVIDER_ERROR',
            oidcIntegration: oidcIntegration,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        const email = z
          .string()
          // make sure the email is transformed to lower-case
          // sometimes the OIDC provider love giving us custom formatted ones
          .transform(email => email.toLowerCase())
          .safeParse(userInfoBody.data.email);

        if (!email.data) {
          req.log.debug('user info endpoint response did not contain the email grant');
          broadcastLog(
            oidcIntegration.id,
            `missing email grant received from user info endpoint '${oidcIntegration.userinfoEndpoint}. HTTP Status: ${userInfoResponse.status}. ${describeUserInfoBody(userInfoResponse.body)}.`,
          );

          recordSignInFailedAuditLog(req, {
            email: null,
            method: 'oidc',
            reason: 'IDENTITY_PROVIDER_ERROR',
            oidcIntegration: oidcIntegration,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        // Check whether the email is allowed to sign-up via this idetity provider
        const emailDomain = getEmailDomain(email.data);
        const verifiedDomain = emailDomain
          ? await oidcIntegrations.findVerifiedDomainByName(emailDomain)
          : null;

        if (verifiedDomain && verifiedDomain.oidcIntegrationId !== oidcIntegration.id) {
          const enforcingOIDCIntegration = await storage.getOIDCIntegrationById({
            oidcIntegrationId: verifiedDomain.oidcIntegrationId,
          });

          if (enforcingOIDCIntegration?.oidcForVerifiedDomainsRequired) {
            req.log.debug(
              'the resolved domain of this user is verified with another organization that enforces login through its identity provider. (domain=%s, oidcIntegrationId=%s)',
              emailDomain,
              enforcingOIDCIntegration.id,
            );

            recordSignInFailedAuditLog(req, {
              email: email.data,
              method: 'oidc',
              reason: 'SSO_REQUIRED',
              oidcIntegration: oidcIntegration,
            });

            return rep.status(200).send({
              status: 'SIGN_IN_UP_NOT_ALLOWED',
              reason: 'Sign in failed. Please contact your organization administrator.',
            });
          }
        }

        req.log.debug('lookup existing user for sub and oidc integration');

        const rawExternalIdClaim = (userInfoBody.data as Record<string, unknown>)[
          oidcIntegration.userIdClaim
        ];

        if (rawExternalIdClaim == null) {
          req.log.debug("user id claim '%s' is missing in user info.", oidcIntegration.userIdClaim);
          broadcastLog(
            oidcIntegration.id,
            `unexpected body received from the user info endpoint '${oidcIntegration.userinfoEndpoint}'.` +
              ` Expected '${oidcIntegration.userIdClaim}'claim.` +
              ` HTTP Status: ${userInfoResponse.status}. ${describeUserInfoBody(userInfoResponse.body)}.`,
          );

          recordSignInFailedAuditLog(req, {
            email: email.data,
            method: 'oidc',
            reason: 'IDENTITY_PROVIDER_ERROR',
            oidcIntegration: oidcIntegration,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        const externalUserId = z.string().safeParse(rawExternalIdClaim).data ?? null;

        if (!externalUserId) {
          req.log.debug(
            "user id claim is not a string '%s' is missing in user info.",
            oidcIntegration.userIdClaim,
          );
          broadcastLog(
            oidcIntegration.id,
            `unexpected body received from the user info endpoint '${oidcIntegration.userinfoEndpoint}'.` +
              ` Expected '${oidcIntegration.userIdClaim}' claim to be a string.` +
              ` HTTP Status: ${userInfoResponse.status}. ${describeUserInfoBody(userInfoResponse.body)}.`,
          );

          recordSignInFailedAuditLog(req, {
            email: email.data,
            method: 'oidc',
            reason: 'IDENTITY_PROVIDER_ERROR',
            oidcIntegration: oidcIntegration,
          });

          return rep.status(200).send({
            status: 'SIGN_IN_UP_NOT_ALLOWED',
            reason: 'Sign in failed. Please contact your organization administrator.',
          });
        }

        let supertokenUser = await supertokensStore.findOIDCUserByExternalIdAndOIDCIntegrationId({
          oidcIntegrationId: oidcIntegration.id,
          externalId: externalUserId,
        });
        const organization = await storage.getOrganization({
          organizationId: oidcIntegration.linkedOrganizationId,
        });

        if (!supertokenUser) {
          req.log.debug('no existing user found.');

          if (
            (organization.featureFlags.scim || isSCIMEnabled) &&
            oidcIntegration.userProvisioningRequired
          ) {
            req.log.debug('oidc integration settings requires user being provisioned.');

            recordSignInFailedAuditLog(req, {
              email: email.data,
              method: 'oidc',
              reason: 'USER_NOT_PROVISIONED',
              oidcIntegration: oidcIntegration,
            });

            return rep.status(200).send({
              status: 'SIGN_IN_UP_NOT_ALLOWED',
              reason: 'Sign in failed. Please contact your organization administrator.',
            });
          }

          req.log.debug('create new supertokens user.');
          supertokenUser = await supertokensStore.createOIDCUser({
            email: email.data,
            oidcIntegrationId: oidcIntegration.id,
            externalId: externalUserId,
          });
        }

        const maybeHiveUser = await storage.getUserBySuperTokenId({
          superTokensUserId: supertokenUser.userId,
        });

        if (organization.featureFlags.scim || isSCIMEnabled) {
          if (maybeHiveUser?.provisioningStatus === 'active' && maybeHiveUser.deactivatedAt) {
            req.log.debug('user is deactivated.');

            recordSignInFailedAuditLog(req, {
              email: email.data,
              method: 'oidc',
              reason: 'USER_DEACTIVATED',
              oidcIntegration: oidcIntegration,
            });

            return rep.status(200).send({
              status: 'SIGN_IN_UP_NOT_ALLOWED',
              reason: 'Sign in failed. Please contact your organization administrator.',
            });
          }

          if (
            oidcIntegration.userProvisioningRequired &&
            (!maybeHiveUser ||
              (maybeHiveUser.provisionedByOrganizationId !== organization.id &&
                // the owner always bypasses access restrictions
                organization.ownerId !== maybeHiveUser.id))
          ) {
            req.log.debug('oidc integration settings requires user being provisioned.');

            recordSignInFailedAuditLog(req, {
              email: email.data,
              method: 'oidc',
              reason: 'USER_NOT_PROVISIONED',
              oidcIntegration: oidcIntegration,
            });

            return rep.status(200).send({
              status: 'SIGN_IN_UP_NOT_ALLOWED',
              reason: 'Sign in failed. Please contact your organization administrator.',
            });
          }
        }

        // only perform these updates if the user is not provisioned
        // if the user is provisioned the SCIM provider is the source of truth for all attributes
        if (
          (!organization.featureFlags.scim && !isSCIMEnabled) ||
          !maybeHiveUser?.provisionedByOrganizationId
        ) {
          if (supertokenUser.email !== email.data) {
            req.log.debug('providers email has changed. Update record.');
            supertokenUser = await supertokensStore.updateOIDCUserEmail({
              userId: supertokenUser.userId,
              newEmail: email.data,
            });

            if (!supertokenUser) {
              recordSignInFailedAuditLog(req, {
                email: email.data,
                method: 'oidc',
                reason: 'NOT_ALLOWED',
                oidcIntegration: oidcIntegration,
              });

              return rep.status(200).send({
                status: 'SIGN_IN_UP_NOT_ALLOWED',
                reason: 'Sign in failed. Please contact your organization administrator.',
              });
            }
          }

          req.log.debug('supertokens user provisioned. ensure hive user exists');
          // The email address is only proven if this integration verified ownership of its domain.
          // Anyone can configure an OIDC integration that asserts arbitrary email addresses.
          const oidcEmailDomain = getEmailDomain(email.data);
          const isOIDCEmailDomainVerified = oidcEmailDomain
            ? !!(await oidcIntegrations.findVerifiedDomainByOIDCIntegrationIdAndDomainName(
                oidcIntegration.id,
                oidcEmailDomain,
              ))
            : false;

          const ensureUserExists = await storage.ensureUserExists({
            superTokensUserId: supertokenUser.userId,
            // make sure we are not updating the email when the user was provisioned
            email: maybeHiveUser?.provisionedByOrganizationId ? maybeHiveUser.email : email.data,
            firstName: null,
            lastName: null,
            // make sure that if the user was provisioned we do not apply the constraint for "require oidc integration"
            oidcIntegration: maybeHiveUser?.provisionedByOrganizationId
              ? null
              : {
                  id: oidcIntegration.id,
                },
            emailTrusted: isOIDCEmailDomainVerified,
          });

          if (!ensureUserExists.ok && ensureUserExists.pendingLink) {
            const linkRequestId = await requestIdentityLink(req, {
              pendingUser: ensureUserExists.pendingLink.user,
              identityId: supertokenUser.userId,
              email: email.data,
              method: 'oidc',
              oidcIntegration,
            });

            return rep.status(200).send({
              status: 'SIGN_IN_UP_NOT_ALLOWED',
              reason: ACCOUNT_LINK_CONFIRMATION_REQUIRED_MESSAGE,
              linkRequestId,
            });
          }

          if (!ensureUserExists.ok) {
            req.log.debug('creating hive user is not allowed. Reason: %s', ensureUserExists.reason);

            recordSignInFailedAuditLog(req, {
              email: email.data,
              method: 'oidc',
              reason: 'NOT_ALLOWED',
              oidcIntegration: oidcIntegration,
            });

            return rep.status(200).send({
              status: 'SIGN_IN_UP_NOT_ALLOWED',
              reason: 'Sign in not allowed.',
            });
          }
          hiveUser = ensureUserExists.user;
          newUser = ensureUserExists.action === 'created';
          supertokensUser = supertokenUser;
        } else {
          hiveUser = maybeHiveUser;
          supertokensUser = supertokenUser;
        }
      } else {
        return rep.status(200).send({
          status: 'SIGN_IN_UP_NOT_ALLOWED',
          reason: 'Unsupported sing in method.',
        });
      }

      req.log.debug('create new session for user');

      const { session, refreshToken, accessToken } = await createNewSession(
        supertokensStore,
        {
          hiveUser: hiveUser,
          oidcIntegrationId: oidcIntegration?.id ?? null,
          superTokensUserId: supertokensUser.userId,
        },
        {
          refreshTokenKey: secrets.refreshTokenKey,
          accessTokenKey,
        },
      );

      recordSignInSuccessAuditLog(req, {
        user: hiveUser,
        superTokensUserId: supertokensUser.userId,
        method: parsedBody.data.thirdPartyId,
        oidcIntegration,
        providerVerifiedEmail,
        newUser,
      });

      const frontToken = createFrontToken({
        superTokensUserId: supertokensUser.userId,
        accessToken,
      });

      return rep
        .setCookie('sRefreshToken', refreshToken, {
          httpOnly: true,
          secure: true,
          path: '/auth-api/session/refresh',
          sameSite: 'lax',
          expires: new Date(session.expiresAt),
        })
        .setCookie('sAccessToken', accessToken.token, {
          httpOnly: true,
          secure: true,
          path: '/',
          sameSite: 'lax',
          expires: new Date(session.expiresAt),
        })
        .header('front-token', frontToken)
        .header('access-control-expose-headers', 'front-token')
        .send({
          status: 'OK',
          user: {
            id: supertokensUser.userId,
            isPrimaryUser: false,
            tenantIds: ['public'],
            timeJoined: supertokensUser.timeJoined,
            emails: [supertokensUser.email],
            phoneNumbers: [],
            thirdParty: [
              {
                id: supertokensUser.thirdPartyId,
                userId: supertokensUser.thirdPartyUserId,
              },
            ],
            loginMethods: [
              {
                tenantIds: ['public'],
                recipeUserId: supertokensUser.userId,
                verified: false,
                timeJoined: supertokensUser.timeJoined,
                recipeId: 'thirdparty',
                email: supertokensUser.email,
              },
            ],
          },
        });
    },
  });
}

const GenericFormFieldBody = z.object({
  formFields: z.array(
    z.object({
      id: z.string(),
      value: z.string(),
    }),
  ),
});

const SignUpBodyModel = GenericFormFieldBody.extend({});

const SignInBodyModel = GenericFormFieldBody.extend({});

const UserPasswordResetBodyModel = GenericFormFieldBody.extend({
  method: z.literal('token'),
  token: z.string(),
});

const UserPasswordResetTokenBodyModel = GenericFormFieldBody.extend({});

const AuthorisationurlQueryParamsModel = z.object({
  thirdPartyId: z.string(),
  redirectURIOnProviderDashboard: z.string(),
  oidc_id: z.string().optional(),
});

const SignInMethodModel = z.enum(['emailpassword', 'github', 'google', 'okta', 'oidc']);
type SignInMethod = z.output<typeof SignInMethodModel>;

type SignInFailureReason =
  | 'UNKNOWN_USER'
  | 'INVALID_CREDENTIALS'
  | 'SSO_REQUIRED'
  | 'USER_NOT_PROVISIONED'
  | 'USER_DEACTIVATED'
  | 'IDENTITY_PROVIDER_ERROR'
  | 'NOT_ALLOWED'
  | 'ACCOUNT_LINK_CONFIRMATION_REQUIRED';

const ThirdPartySigninupModel = z.object({
  thirdPartyId: z.string(),
  redirectURIInfo: z.object({
    // pkceCodeVerifier: z.string(),
    redirectURIOnProviderDashboard: z.string(),
    redirectURIQueryParams: z.object({
      code: z.string().optional(),
      iss: z.string().optional(),
      redirectToPath: z.string().optional(),
      scope: z.string().optional(),
      session_state: z.string().optional(),
      state: z.string().optional(),
    }),
  }),
});

function parseJSONSafe(input: string):
  | {
      type: 'error';
      error: unknown;
    }
  | {
      type: 'success';
      data: unknown;
    } {
  try {
    return {
      type: 'success',
      data: JSON.parse(input),
    };
  } catch (error) {
    return {
      type: 'error',
      error,
    };
  }
}

/**
 * Get the domain part of an email address.
 * Returns `null` for input that is not shaped like an email address (e.g. `foo`, `foo@` or `a@b@c`),
 * as callers might receive unvalidated user input.
 */
function getEmailDomain(email: string): string | null {
  const parts = email.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return null;
  }
  return parts[1];
}
