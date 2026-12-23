import { Injectable } from 'graphql-modules';

@Injectable()
export class OIDCIntegrationConfig {
  constructor(
    /** Whether OIDC integrations are enabled. */
    public readonly isEnabled: boolean,
    /** Whether SCIM provisioning is globally enabled. */
    public readonly isSCIMEnabled: boolean,
    /** Private network hosts that can be used for the token and user info endpoints. */
    public readonly allowedPrivateHosts: readonly string[],
  ) {}
}
