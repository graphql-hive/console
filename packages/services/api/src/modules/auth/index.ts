import { createModule } from 'graphql-modules';
import { AuditLogManager } from '../audit-logs/providers/audit-logs-manager';
import { AccountLinking } from './providers/account-linking';
import { AuthManager } from './providers/auth-manager';
import { EmailVerification } from './providers/email-verification';
import { OAuthCache } from './providers/oauth-cache';
import { OrganizationAccessTokenValidationCache } from './providers/organization-access-token-validation-cache';
import { UserManager } from './providers/user-manager';
import { UserSignInMethods } from './providers/user-sign-in-methods';
import { resolvers } from './resolvers.generated';
import typeDefs from './module.graphql';

export const authModule = createModule({
  id: 'auth',
  dirname: __dirname,
  typeDefs,
  resolvers,
  providers: [
    AuthManager,
    AccountLinking,
    EmailVerification,
    UserManager,
    UserSignInMethods,
    AuditLogManager,
    OrganizationAccessTokenValidationCache,
    OAuthCache,
  ],
});
