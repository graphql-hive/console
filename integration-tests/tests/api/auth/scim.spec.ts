import humanId from 'human-id';
import { password } from 'testkit/auth';
import {
  addGroupMappingToGroup,
  assignMemberRole,
  confirmSCIMManagementForMember,
  createMemberRole,
  createOrganization,
  createPersonalAccessToken,
  deleteOrganizationMember,
  inviteToOrganization,
  joinOrganization,
  leaveOrganization,
  readProjectInfo,
  requestOrganizationTransfer,
  updateMe,
  updateMemberRole,
} from 'testkit/flow';
import { graphql } from 'testkit/gql';
import { ResourceAssignmentModeType } from 'testkit/gql/graphql';
import { execute } from 'testkit/graphql';
import { initSeed } from 'testkit/seed';
import { getServiceHost } from 'testkit/utils';
import z from 'zod';
import { SuperTokensStore } from '@hive/api/modules/auth/providers/supertokens-store';
import { NoopLogger } from '@hive/api/modules/shared/providers/logger';
import { psql } from '@hive/postgres';
import { invariant } from '@hive/service-common';
import { createStorage } from '@hive/storage';
import { clickHouseQuery } from '../../../testkit/clickhouse';
import { assertSignInUpSucceeded } from '../../../testkit/oidc-integration';
import { createScimTestkit } from '../../../testkit/scim';
import { fetchPermissions } from '../access-tokens/shared';

const baseUrl = await getServiceHost('server', 3001).then(r => `http://${r}`);

const MembersBySCIMManagementConfirmationQuery = graphql(`
  query MembersBySCIMManagementConfirmation(
    $organizationId: ID!
    $needsSCIMManagementConfirmation: Boolean!
  ) {
    organization(reference: { byId: $organizationId }) {
      pendingSCIMManagementConfirmationsCount
      members(filters: { needsSCIMManagementConfirmation: $needsSCIMManagementConfirmation }) {
        edges {
          node {
            user {
              id
              provisionInfo {
                provisioningStatus
              }
            }
          }
        }
      }
    }
  }
`);

function newUserValues() {
  return {
    schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
    userName: `marty+${crypto.randomUUID()}@mcfly.dev`,
    name: { givenName: 'Marty', familyName: 'McFly' },
    emails: [{ primary: true, value: 'marty@mcfly.dev', type: 'work' }],
    locale: 'en-US',
    externalId: crypto.randomUUID(),
    active: true,
  };
}

function newGroupValues() {
  return {
    schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
    displayName: crypto.randomUUID(),
    members: [],
  };
}

test.concurrent('requires the organization SCIM feature flag', async ({ expect }) => {
  const owner = await initSeed().createOwner();
  const org = await owner.createOrg();
  await org.setFeatureFlag('scim', true);
  await org.createOIDCIntegration();
  const accessToken = await org.createOrganizationAccessToken({
    permissions: ['scim:provision'],
    resources: { mode: ResourceAssignmentModeType.Granular },
  });
  await org.setFeatureFlag('scim', false);

  const scim = createScimTestkit({
    baseUrl,
    headers: { Authorization: `Bearer ${accessToken.privateAccessKey}` },
  });
  const response = await scim.getResourceTypes({ expectedStatus: 401 });

  expect(response.body).toMatchObject({
    detail: 'SCIM is not enabled for this organization.',
  });
});

describe.concurrent('/Users', () => {
  describe.concurrent('POST', () => {
    test.concurrent('create new user succeeds', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const { pool } = await seed.createDbConnection();
      const { registerFakeDomain } = await org.createOIDCIntegration();
      const domain = await registerFakeDomain();
      const userEmail = 'marty@' + domain;
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const externalUserId = '00u13w8ptpbdysgOl698';
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const usersPostResponse = await scim.createUser({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: userEmail,
        name: { givenName: 'Marty', familyName: 'McFly' },
        emails: [{ primary: true, value: userEmail, type: 'work' }],
        displayName: 'Marty McFly',
        locale: 'en-US',
        externalId: externalUserId,
        groups: [],
        active: true,
      });
      expect(usersPostResponse.headers.get('content-type')).toBe('application/scim+json');
      expect(usersPostResponse.body).toEqual({
        emails: [
          {
            primary: true,
            type: 'work',
            value: userEmail,
          },
        ],
        externalId: externalUserId,
        id: expect.any(String),
        active: true,
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: userEmail,
        groups: [],
        meta: {
          resourceType: 'User',
          created: expect.any(String),
          lastModified: expect.any(String),
          location: baseUrl + '/scim/v2/Users/' + usersPostResponse.body.id,
        },
      });
      expect(
        await pool.oneFirst(psql`
          SELECT "provisioning_status"
          FROM "users"
          WHERE "id" = ${usersPostResponse.body.id}
        `),
      ).toEqual('active');
    });
    test.concurrent(
      're-creating an active provisioned user fails and preserves its provisioning status',
      async ({ expect }) => {
        const seed = initSeed();
        const owner = await seed.createOwner();
        const org = await owner.createOrg();
        await org.setFeatureFlag('scim', true);
        const { pool } = await seed.createDbConnection();
        const { registerFakeDomain } = await org.createOIDCIntegration();
        const domain = await registerFakeDomain();
        const accessToken = await org.createOrganizationAccessToken({
          permissions: ['scim:provision'],
          resources: { mode: ResourceAssignmentModeType.Granular },
        });
        const scim = createScimTestkit({
          baseUrl,
          headers: {
            'Content-Type': 'application/scim+json',
            Authorization: 'Bearer ' + accessToken.privateAccessKey,
          },
        });
        const externalId = crypto.randomUUID();
        const email = 'marty.mcfly@' + domain;
        const user = {
          ...newUserValues(),
          userName: email,
          emails: [{ primary: true, value: email, type: 'work' }],
          externalId,
        };
        const createdUser = await scim.createUser(user);

        const recreateResponse = await scim.createUser(user, { expectedStatus: 409 });

        expect(recreateResponse.body).toMatchObject({
          detail: 'A user with the same external id already exists.',
          status: 409,
        });
      },
    );
    test.concurrent(
      'create new user without emails infers email from userName',
      async ({ expect }) => {
        const seed = initSeed();
        const owner = await seed.createOwner();
        const org = await owner.createOrg();
        await org.setFeatureFlag('scim', true);
        const { registerFakeDomain } = await org.createOIDCIntegration();
        const domain = await registerFakeDomain();
        const accessToken = await org.createOrganizationAccessToken({
          permissions: ['scim:provision'],
          resources: { mode: ResourceAssignmentModeType.Granular },
        });
        const userName = 'marty.mcfly@' + domain;
        const scim = createScimTestkit({
          baseUrl,
          headers: {
            'Content-Type': 'application/scim+json',
            Authorization: 'Bearer ' + accessToken.privateAccessKey,
          },
        });

        const response = await scim.createUser({
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
          userName,
          externalId: crypto.randomUUID(),
          active: true,
        });

        expect(response.body).toMatchObject({
          userName,
          emails: [{ primary: true, type: 'work', value: userName }],
        });
      },
    );
    test.concurrent(
      'create new multiple users withdifferent emails succeeds',
      async ({ expect }) => {
        const seed = initSeed();
        const owner = await seed.createOwner();
        const org = await owner.createOrg();
        await org.setFeatureFlag('scim', true);
        const { registerFakeDomain } = await org.createOIDCIntegration();
        const domain = await registerFakeDomain();
        const accessToken = await org.createOrganizationAccessToken({
          permissions: ['scim:provision'],
          resources: { mode: ResourceAssignmentModeType.Granular },
        });
        const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
        const externalUserId = 'externbal_user_id';
        const headers = {
          'Content-Type': 'application/scim+json',
          Authorization: scimAuthHeader,
        };
        const scim = createScimTestkit({ baseUrl, headers });
        const usersPostResponse = await scim.createUser({
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
          userName: 'emmett.brown@' + domain,
          name: { givenName: 'Emmett', familyName: 'Brown' },
          emails: [{ primary: true, value: 'emmett.brown@' + domain, type: 'work' }],
          displayName: 'Emmett Brown',
          locale: 'en-US',
          externalId: externalUserId,
          groups: [],
          active: true,
        });

        expect(usersPostResponse.body).toEqual({
          emails: [
            {
              primary: true,
              type: 'work',
              value: 'emmett.brown@' + domain,
            },
          ],
          externalId: externalUserId,
          id: expect.any(String),
          active: true,
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
          userName: 'emmett.brown@' + domain,
          groups: [],
          meta: {
            resourceType: 'User',
            created: expect.any(String),
            lastModified: expect.any(String),
            location: baseUrl + '/scim/v2/Users/' + usersPostResponse.body.id,
          },
        });
      },
    );
    test.concurrent('create new user with non-verified domain fails', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const externalUserId = '00u13w8ptpbdysgOl698';
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const usersPostResponse = await scim.createUser(
        {
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
          userName: 'marty@mcfly.dev',
          name: { givenName: 'Marty', familyName: 'McFly' },
          emails: [{ primary: true, value: 'marty@mcfly.dev', type: 'work' }],
          displayName: 'Marty McFly',
          locale: 'en-US',
          externalId: externalUserId,
          groups: [],
          active: true,
        },
        { expectedStatus: 400 },
      );
      expect(usersPostResponse.body).toMatchInlineSnapshot(`
        {
          detail: Primary email address domain ownership is not verified for this organization.,
          schemas: [
            urn:ietf:params:scim:api:messages:2.0:Error,
          ],
          status: 400,
        }
      `);
    });
    test.concurrent(
      'create user with external id conflict yields correct error response',
      async ({ expect }) => {
        const seed = initSeed();
        const owner = await seed.createOwner();
        const org = await owner.createOrg();
        await org.setFeatureFlag('scim', true);
        const { registerFakeDomain } = await org.createOIDCIntegration();
        const domain = await registerFakeDomain();
        const accessToken = await org.createOrganizationAccessToken({
          permissions: ['scim:provision'],
          resources: { mode: ResourceAssignmentModeType.Granular },
        });
        const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
        const externalUserId = 'externbal_user_id';
        const headers = {
          'Content-Type': 'application/scim+json',
          Authorization: scimAuthHeader,
        };
        const scim = createScimTestkit({ baseUrl, headers });
        const usersPostResponse = await scim.createUser({
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
          userName: 'emmett.brown@' + domain,
          name: { givenName: 'Emmett', familyName: 'Brown' },
          emails: [{ primary: true, value: 'emmett.brown@' + domain, type: 'work' }],
          displayName: 'Emmett Brown',
          locale: 'en-US',
          externalId: externalUserId,
          groups: [],
          active: true,
        });
        const conflictUsersPostResponse = await scim.createUser(
          {
            schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
            userName: 'marty.mcfly@' + domain,
            name: { givenName: 'Marty', familyName: 'McFly' },
            emails: [{ primary: true, value: 'marty.mcfly@' + domain, type: 'work' }],
            displayName: 'Marty McFly',
            locale: 'en-US',
            externalId: externalUserId,
            groups: [],
            active: true,
          },
          { expectedStatus: 409 },
        );
        expect(conflictUsersPostResponse.body).toMatchInlineSnapshot(`
        {
          detail: A user with the same external id already exists.,
          schemas: [
            urn:ietf:params:scim:api:messages:2.0:Error,
          ],
          status: 409,
        }
      `);
      },
    );
    test.concurrent('create inactive user succeeds', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const { registerFakeDomain } = await org.createOIDCIntegration();
      const domain = await registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const externalUserId = '00u13w8ptpbdysgOl698';
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const usersPostResponse = await scim.createUser({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: 'marty.mcfly@' + domain,
        name: { givenName: 'Marty', familyName: 'McFly' },
        emails: [{ primary: true, value: 'marty.mcfly@' + domain, type: 'work' }],
        displayName: 'Marty McFly',
        locale: 'en-US',
        externalId: externalUserId,
        groups: [],
        active: false,
      });

      expect(usersPostResponse.body).toEqual({
        emails: [
          {
            primary: true,
            type: 'work',
            value: 'marty.mcfly@' + domain,
          },
        ],
        externalId: externalUserId,
        id: expect.any(String),
        groups: [],
        active: false,
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: 'marty.mcfly@' + domain,
        meta: {
          resourceType: 'User',
          created: expect.any(String),
          lastModified: expect.any(String),
          location: baseUrl + '/scim/v2/Users/' + usersPostResponse.body.id,
        },
      });
    });
  });
  describe.concurrent('PUT', () => {
    test.concurrent(
      'update non-existing user yields correct error response',
      async ({ expect }) => {
        const seed = initSeed();
        const owner = await seed.createOwner();
        const org = await owner.createOrg();
        await org.setFeatureFlag('scim', true);
        const { registerFakeDomain } = await org.createOIDCIntegration();
        const domain = await registerFakeDomain();
        const accessToken = await org.createOrganizationAccessToken({
          permissions: ['scim:provision'],
          resources: { mode: ResourceAssignmentModeType.Granular },
        });
        const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
        const externalUserId = '00u13w8ptpbdysgOl698';
        const headers = {
          'Content-Type': 'application/scim+json',
          Authorization: scimAuthHeader,
        };
        const scim = createScimTestkit({ baseUrl, headers });
        const usersPostResponse = await scim.updateUser(
          crypto.randomUUID(),
          {
            schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
            userName: 'marty@mcfly.dev',
            name: { givenName: 'Marty', familyName: 'McFly' },
            emails: [{ primary: true, value: 'marty@mcfly.dev', type: 'work' }],
            displayName: 'Marty McFly',
            locale: 'en-US',
            externalId: externalUserId,
            groups: [],
            active: true,
          },
          { expectedStatus: 404 },
        );
        expect(usersPostResponse.body).toMatchInlineSnapshot(`
        {
          detail: User does not exist.,
          schemas: [
            urn:ietf:params:scim:api:messages:2.0:Error,
          ],
          status: 404,
        }
      `);
      },
    );
    test.concurrent('update active succeeds', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const { registerFakeDomain } = await org.createOIDCIntegration();
      const domain = await registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const externalUserId = '00u13w8ptpbdysgOl698';
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const usersPostResponse = await scim.createUser({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: 'marty.mcfly@' + domain,
        name: { givenName: 'Marty', familyName: 'McFly' },
        emails: [{ primary: true, value: 'marty.mcfly@' + domain, type: 'work' }],
        displayName: 'Marty McFly',
        locale: 'en-US',
        externalId: externalUserId,
        groups: [],
        active: true,
      });

      const usersPutResponse = await scim.updateUser(usersPostResponse.body.id, {
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: 'marty.mcfly@' + domain,
        name: { givenName: 'Marty', familyName: 'McFly' },
        emails: [{ primary: true, value: 'marty.mcfly@' + domain, type: 'work' }],
        displayName: 'Marty McFly',
        locale: 'en-US',
        externalId: externalUserId,
        groups: [],
        active: false,
      });
      expect(usersPutResponse.body).toEqual({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        id: usersPostResponse.body.id,
        userName: 'marty.mcfly@' + domain,
        emails: [{ primary: true, value: 'marty.mcfly@' + domain, type: 'work' }],
        externalId: externalUserId,
        active: false,
        groups: [],
        meta: {
          resourceType: 'User',
          created: expect.any(String),
          lastModified: expect.any(String),
          location: baseUrl + '/scim/v2/Users/' + usersPostResponse.body.id,
        },
      });
    });
    test.concurrent('update email succeeds', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const { registerFakeDomain } = await org.createOIDCIntegration();
      const domain = await registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const externalUserId = '00u13w8ptpbdysgOl698';
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const usersPostResponse = await scim.createUser({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: 'marty.mcfly@' + domain,
        name: { givenName: 'Marty', familyName: 'McFly' },
        emails: [{ primary: true, value: 'marty.mcfly@' + domain, type: 'work' }],
        displayName: 'Marty McFly',
        locale: 'en-US',
        externalId: externalUserId,
        groups: [],
        active: true,
      });

      const usersPutResponse = await scim.updateUser(usersPostResponse.body.id, {
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: 'marty.mcfly2@' + domain,
        name: { givenName: 'Marty', familyName: 'McFly' },
        emails: [{ primary: true, value: 'marty.mcfly2@' + domain, type: 'work' }],
        displayName: 'Marty McFly',
        locale: 'en-US',
        externalId: externalUserId,
        groups: [],
        active: false,
      });
      expect(usersPutResponse.body).toMatchObject({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: 'marty.mcfly2@' + domain,
        emails: [{ primary: true, value: 'marty.mcfly2@' + domain, type: 'work' }],
        active: false,
      });
    });
    test.concurrent('update email to non-verified domain fails', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const { registerFakeDomain } = await org.createOIDCIntegration();
      const domain = await registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const externalUserId = '00u13w8ptpbdysgOl698';
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const usersPostResponse = await scim.createUser({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: 'marty.mcfly@' + domain,
        name: { givenName: 'Marty', familyName: 'McFly' },
        emails: [{ primary: true, value: 'marty.mcfly@' + domain, type: 'work' }],
        displayName: 'Marty McFly',
        locale: 'en-US',
        externalId: externalUserId,
        groups: [],
        active: true,
      });

      const usersPutResponse = await scim.updateUser(
        usersPostResponse.body.id,
        {
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
          emails: [{ primary: true, value: 'marty@mcfly.dev', type: 'work' }],
        },
        { expectedStatus: 400 },
      );
      expect(usersPutResponse.body).toMatchInlineSnapshot(`
        {
          detail: Primary email address domain ownership is not verified for this organization.,
          schemas: [
            urn:ietf:params:scim:api:messages:2.0:Error,
          ],
          status: 400,
        }
      `);
    });
    test.concurrent('update userName succeeds', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const { registerFakeDomain } = await org.createOIDCIntegration();
      const domain = await registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const usersPostResponse = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, value: 'marty.mcfly@' + domain, type: 'work' }],
      });

      const usersPutResponse = await scim.updateUser(usersPostResponse.body.id, {
        userName: 'marty@mcfly.com',
      });
      expect(usersPutResponse.body).toEqual({
        ...usersPostResponse.body,
        userName: 'marty@mcfly.com',
        meta: {
          ...usersPostResponse.body.meta,
          lastModified: expect.any(String),
        },
      });
    });
    test.concurrent(
      'update userName conflict yields correct error response',
      async ({ expect }) => {
        const seed = initSeed();
        const owner = await seed.createOwner();
        const org = await owner.createOrg();
        await org.setFeatureFlag('scim', true);
        const { registerFakeDomain } = await org.createOIDCIntegration();
        const domain = await registerFakeDomain();
        const accessToken = await org.createOrganizationAccessToken({
          permissions: ['scim:provision'],
          resources: { mode: ResourceAssignmentModeType.Granular },
        });
        const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
        const headers = {
          'Content-Type': 'application/scim+json',
          Authorization: scimAuthHeader,
        };
        const scim = createScimTestkit({ baseUrl, headers });
        const usersPostResponse = await scim.createUser({
          ...newUserValues(),
          userName: 'userName1',
          emails: [{ primary: true, value: 'marty.mcfly@' + domain, type: 'work' }],
        });
        const userPostBody = usersPostResponse.body;
        await scim.createUser({
          ...newUserValues(),
          userName: 'userName',
          emails: [{ primary: true, value: 'emmett.brown@' + domain, type: 'work' }],
        });

        const usersPutResponse = await scim.updateUser(
          userPostBody.id,
          {
            userName: 'userName',
          },
          { expectedStatus: 409 },
        );
        expect(usersPutResponse.body).toMatchInlineSnapshot(`
          {
            detail: Another user with the same userName already exists.,
            schemas: [
              urn:ietf:params:scim:api:messages:2.0:Error,
            ],
            status: 409,
          }
        `);
      },
    );
    test.concurrent('update external id', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const { registerFakeDomain } = await org.createOIDCIntegration();
      const domain = await registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const externalUserId = 'iliketurtles';

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const userPostResponse = await scim.createUser({
        ...newUserValues(),
        externalId: externalUserId,
        emails: [{ primary: true, type: 'work', value: 'marty.mcfly@' + domain }],
      });
      const newExternalId = 'ilikesnakes';

      const usersPutResponse = await scim.updateUser(userPostResponse.body.id, {
        externalId: newExternalId,
      });

      expect(usersPutResponse.body).toEqual({
        ...userPostResponse.body,
        externalId: newExternalId,
        meta: {
          ...userPostResponse.body.meta,
          lastModified: expect.any(String),
        },
      });
    });
    test.concurrent(
      'update external id conflict yield correct error response',
      async ({ expect }) => {
        const seed = initSeed();
        const owner = await seed.createOwner();
        const org = await owner.createOrg();
        await org.setFeatureFlag('scim', true);
        const { registerFakeDomain } = await org.createOIDCIntegration();
        const domain = await registerFakeDomain();
        const accessToken = await org.createOrganizationAccessToken({
          permissions: ['scim:provision'],
          resources: { mode: ResourceAssignmentModeType.Granular },
        });
        const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
        const externalUserId = 'iliketurtles';

        const headers = {
          'Content-Type': 'application/scim+json',
          Authorization: scimAuthHeader,
        };
        const scim = createScimTestkit({ baseUrl, headers });
        const firstUserPostResponse = await scim.createUser({
          ...newUserValues(),
          emails: [{ primary: true, type: 'work', value: 'marty.mcfly@' + domain }],
        });
        await scim.createUser({
          ...newUserValues(),
          externalId: externalUserId,
          emails: [{ primary: true, type: 'work', value: 'emmet.brown@' + domain }],
        });

        const usersPutResponse = await scim.updateUser(
          firstUserPostResponse.body.id,
          {
            externalId: externalUserId,
          },
          { expectedStatus: 409 },
        );

        expect(usersPutResponse.body).toMatchInlineSnapshot(`
        {
          detail: Another user with the same external id already exists.,
          schemas: [
            urn:ietf:params:scim:api:messages:2.0:Error,
          ],
          status: 409,
        }
      `);
      },
    );

    test.concurrent(
      'updates are batched and not partialy applied in case of an error (email)',
      async ({ expect }) => {
        const seed = initSeed();
        const owner = await seed.createOwner();
        const org = await owner.createOrg();
        await org.setFeatureFlag('scim', true);
        const { registerFakeDomain } = await org.createOIDCIntegration();
        const domain = await registerFakeDomain();
        const accessToken = await org.createOrganizationAccessToken({
          permissions: ['scim:provision'],
          resources: { mode: ResourceAssignmentModeType.Granular },
        });
        const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
        const externalUserId = 'iliketurtles';

        const headers = {
          'Content-Type': 'application/scim+json',
          Authorization: scimAuthHeader,
        };
        const scim = createScimTestkit({ baseUrl, headers });

        const userPostResponse = await scim.createUser({
          ...newUserValues(),
          externalId: externalUserId,
          emails: [{ primary: true, type: 'work', value: 'marty.mcfly@' + domain }],
        });

        // this test depends on business logic order!
        // Active property update is applied before the emails update
        await scim.updateUser(
          userPostResponse.body.id,
          {
            active: false,
            emails: [{ primary: true, value: 'marty@mcfly.dev', type: 'work' }],
          },
          { expectedStatus: 400 },
        );

        const result = await scim.getUser(userPostResponse.body.id);
        expect(result.body).toMatchObject({
          active: true,
        });
      },
    );
  });
  describe.concurrent('PATCH', () => {
    test.concurrent('non-existing user', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const usersPatchResponse = await scim.patchUser(
        crypto.randomUUID(),
        {
          Operations: [{ op: 'replace', path: 'active', value: false }],
        },
        { expectedStatus: 404 },
      );
      expect(usersPatchResponse.body).toMatchInlineSnapshot(`
        {
          detail: User does not exist.,
          schemas: [
            urn:ietf:params:scim:api:messages:2.0:Error,
          ],
          status: 404,
        }
      `);
    });
    test.concurrent('update active', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const usersPostResponse = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'marty.mcfly@' + domain }],
      });
      const userPostBody = usersPostResponse.body;
      let usersPatchResponse = await scim.patchUser(userPostBody.id, {
        Operations: [{ op: 'replace', path: 'active', value: false }],
      });
      expect(usersPatchResponse.body).toEqual({
        ...userPostBody,
        active: false,
        meta: {
          ...userPostBody.meta,
          lastModified: expect.any(String),
        },
      });

      usersPatchResponse = await scim.patchUser(userPostBody.id, {
        Operations: [{ op: 'replace', path: 'active', value: true }],
      });
      expect(usersPatchResponse.body).toEqual({
        ...userPostBody,
        active: true,
        meta: {
          ...userPostBody.meta,
          lastModified: expect.any(String),
        },
      });
    });
    test.concurrent('update email (full object replacement)', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const usersPostResponse = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'marty.mcfly@' + domain }],
      });
      const userPostBody = usersPostResponse.body;

      const usersPatchResponse = await scim.patchUser(userPostBody.id, {
        Operations: [
          {
            op: 'replace',
            path: 'emails',
            value: [{ value: 'marty.mcfly.2@' + domain, primary: true, type: 'work' }],
          },
        ],
      });
      expect(usersPatchResponse.body).toEqual({
        ...userPostBody,
        emails: [
          {
            primary: true,
            type: 'work',
            value: 'marty.mcfly.2@' + domain,
          },
        ],
        meta: {
          ...userPostBody.meta,
          lastModified: expect.any(String),
        },
      });
    });
    test.concurrent('update email (via emails[type eq "work"].value)', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const usersPostResponse = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'marty.mcfly@' + domain }],
      });
      const usersPatchResponse = await scim.patchUser(usersPostResponse.body.id, {
        schemas: ['urn:ietf:params:scim:api:messages:2.0:PatchOp'],
        Operations: [
          {
            op: 'replace',
            path: 'emails[type eq "work"].value',
            value: 'marty.mcfly2@' + domain,
          },
        ],
      });
      expect(usersPatchResponse.body).toEqual({
        ...usersPostResponse.body,
        emails: [
          {
            primary: true,
            type: 'work',
            value: 'marty.mcfly2@' + domain,
          },
        ],
        meta: {
          ...usersPostResponse.body.meta,
          lastModified: expect.any(String),
        },
      });
    });
    test.concurrent(
      'update provider-shaped user with filtered email and pathless operations',
      async ({ expect }) => {
        const seed = initSeed();
        const owner = await seed.createOwner();
        const org = await owner.createOrg();
        await org.setFeatureFlag('scim', true);
        const { registerFakeDomain } = await org.createOIDCIntegration();
        const firstDomain = await registerFakeDomain();
        const secondDomain = await registerFakeDomain();
        const accessToken = await org.createOrganizationAccessToken({
          permissions: ['scim:provision'],
          resources: { mode: ResourceAssignmentModeType.Granular },
        });
        const scim = createScimTestkit({
          baseUrl,
          headers: {
            'Content-Type': 'application/scim+json; charset=utf-8',
            Authorization: 'Bearer ' + accessToken.privateAccessKey,
          },
        });
        const userResponse = await scim.createUser({
          active: true,
          emails: [
            {
              type: 'work',
              value: 'martine@' + firstDomain,
            },
          ],
          externalId: 'f86d4d19-da78-47bd-8cc4-55b15325f46f',
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
          userName: 'marilie.bashirian@armstrongnader.ca',
        });

        const patchResponse = await scim.patchUser(userResponse.body.id, {
          Operations: [
            {
              op: 'replace',
              path: 'emails[type eq "work"].value',
              value: 'finn@' + secondDomain,
            },
            {
              op: 'replace',
              value: {
                active: true,
                externalId: 'ce40cc63-ff7f-442c-9785-d39571afe648',
              },
            },
          ],
          schemas: ['urn:ietf:params:scim:api:messages:2.0:PatchOp'],
        });

        expect(patchResponse.body).toEqual({
          ...userResponse.body,
          active: true,
          emails: [
            {
              primary: true,
              type: 'work',
              value: 'finn@' + secondDomain,
            },
          ],
          externalId: 'ce40cc63-ff7f-442c-9785-d39571afe648',
          meta: {
            ...userResponse.body.meta,
            lastModified: expect.any(String),
          },
        });
      },
    );
    test.concurrent('update email to non-verified domain fails', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const { registerFakeDomain } = await org.createOIDCIntegration();
      const domain = await registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const externalUserId = '00u13w8ptpbdysgOl698';
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const usersPostResponse = await scim.createUser({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: 'marty.mcfly@' + domain,
        name: { givenName: 'Marty', familyName: 'McFly' },
        emails: [{ primary: true, value: 'marty.mcfly@' + domain, type: 'work' }],
        displayName: 'Marty McFly',
        locale: 'en-US',
        externalId: externalUserId,
        groups: [],
        active: true,
      });
      const usersPatchResponse = await scim.patchUser(
        usersPostResponse.body.id,
        {
          Operations: [
            {
              op: 'replace',
              path: 'emails',
              value: [{ value: 'marty@mcfly.dev', primary: true, type: 'work' }],
            },
          ],
        },
        { expectedStatus: 400 },
      );
      expect(usersPatchResponse.body).toMatchInlineSnapshot(`
        {
          detail: Primary email address domain ownership is not verified for this organization.,
          schemas: [
            urn:ietf:params:scim:api:messages:2.0:Error,
          ],
          status: 400,
        }
      `);
    });
    test.concurrent('update userName', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const usersPostResponse = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'marty.mcfly@' + domain }],
      });
      const usersPatchResponse = await scim.patchUser(usersPostResponse.body.id, {
        Operations: [
          {
            op: 'replace',
            path: 'userName',
            value: 'marty.mcfly.69@' + domain,
          },
        ],
      });
      expect(usersPatchResponse.body).toEqual({
        ...usersPostResponse.body,
        userName: 'marty.mcfly.69@' + domain,
        meta: {
          ...usersPostResponse.body.meta,
          lastModified: expect.any(String),
        },
      });
    });
    test.concurrent('update external id', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const externalUserId = 'iliketurtles';

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const userPostResponse = await scim.createUser({
        ...newUserValues(),
        externalId: externalUserId,
        emails: [{ primary: true, type: 'work', value: 'marty.mcfly@' + domain }],
      });
      const newExternalId = 'ilikesnakes';

      const usersPatchResponse = await scim.patchUser(userPostResponse.body.id, {
        Operations: [
          {
            op: 'replace',
            path: 'externalId',
            value: newExternalId,
          },
        ],
      });

      expect(usersPatchResponse.body).toEqual({
        ...userPostResponse.body,
        externalId: newExternalId,
        meta: {
          ...userPostResponse.body.meta,
          lastModified: expect.any(String),
        },
      });
    });
  });
  test.concurrent('includes groups in user update responses', async ({ expect }) => {
    const seed = initSeed();
    const owner = await seed.createOwner();
    const org = await owner.createOrg();
    await org.setFeatureFlag('scim', true);
    const oidc = await org.createOIDCIntegration();
    const domain = await oidc.registerFakeDomain();
    const accessToken = await org.createOrganizationAccessToken({
      permissions: ['scim:provision'],
      resources: { mode: ResourceAssignmentModeType.Granular },
    });
    const headers = {
      'Content-Type': 'application/scim+json',
      Authorization: 'Bearer ' + accessToken.privateAccessKey,
    };
    const scim = createScimTestkit({ baseUrl, headers });

    const user = await scim
      .createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'grouped-user@' + domain }],
      })
      .then(response => response.body);
    const firstGroup = await scim.createGroup(newGroupValues()).then(response => response.body);
    const secondGroup = await scim.createGroup(newGroupValues()).then(response => response.body);
    await scim.patchGroup(firstGroup.id, {
      Operations: [{ op: 'add', path: 'members', value: [{ value: user.id }] }],
    });
    await scim.patchGroup(secondGroup.id, {
      Operations: [{ op: 'add', path: 'members', value: [{ value: user.id }] }],
    });

    const expectedGroups = [firstGroup, secondGroup].map(group => ({
      value: group.id,
      $ref: baseUrl + '/scim/v2/Groups/' + group.id,
    }));

    const putResponse = await scim.updateUser(user.id, { userName: 'Updated with PUT' });
    expect(putResponse.body).toMatchObject({
      id: user.id,
      userName: 'Updated with PUT',
      groups: expect.arrayContaining(expectedGroups),
    });
    expect(putResponse.body.groups).toHaveLength(2);

    const patchResponse = await scim.patchUser(user.id, {
      Operations: [{ op: 'replace', path: 'userName', value: 'Updated with PATCH' }],
    });
    expect(patchResponse.body).toMatchObject({
      id: user.id,
      userName: 'Updated with PATCH',
      groups: expect.arrayContaining(expectedGroups),
    });
    expect(patchResponse.body.groups).toHaveLength(2);
  });

  describe.concurrent('GET', () => {
    test.concurrent('includes groups in list and individual user responses', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: 'Bearer ' + accessToken.privateAccessKey,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      const firstUser = await scim
        .createUser({
          ...newUserValues(),
          externalId: 'first-grouped-user',
          emails: [{ primary: true, type: 'work', value: 'first-grouped-user@' + domain }],
        })
        .then(response => response.body);
      const secondUser = await scim
        .createUser({
          ...newUserValues(),
          externalId: 'second-grouped-user',
          emails: [{ primary: true, type: 'work', value: 'second-grouped-user@' + domain }],
        })
        .then(response => response.body);
      const firstGroup = await scim.createGroup(newGroupValues()).then(response => response.body);
      const secondGroup = await scim.createGroup(newGroupValues()).then(response => response.body);
      const sharedGroup = await scim.createGroup(newGroupValues()).then(response => response.body);

      await scim.patchGroup(firstGroup.id, {
        Operations: [{ op: 'add', path: 'members', value: [{ value: firstUser.id }] }],
      });
      await scim.patchGroup(sharedGroup.id, {
        Operations: [{ op: 'add', path: 'members', value: [{ value: firstUser.id }] }],
      });
      await scim.patchGroup(secondGroup.id, {
        Operations: [{ op: 'add', path: 'members', value: [{ value: secondUser.id }] }],
      });
      await scim.patchGroup(sharedGroup.id, {
        Operations: [{ op: 'add', path: 'members', value: [{ value: secondUser.id }] }],
      });

      const toGroupReferences = (groups: Array<{ id: string }>) =>
        groups.map(group => ({
          value: group.id,
          $ref: baseUrl + '/scim/v2/Groups/' + group.id,
        }));
      const firstUserGroups = toGroupReferences([firstGroup, sharedGroup]);
      const secondUserGroups = toGroupReferences([secondGroup, sharedGroup]);
      const expectUserGroups = (
        resource: { id: string; groups: Array<{ value: string; $ref: string }> } | undefined,
        userId: string,
        groups: Array<{ value: string; $ref: string }>,
      ) => {
        invariant(resource, `Expected user ${userId} to be present.`);
        expect(resource.id).toEqual(userId);
        expect(resource.groups).toHaveLength(groups.length);
        expect(resource.groups).toEqual(expect.arrayContaining(groups));
      };

      const firstUserResponse = await scim.getUser(firstUser.id);
      expectUserGroups(firstUserResponse.body, firstUser.id, firstUserGroups);

      const secondUserResponse = await scim.getUser(secondUser.id);
      expectUserGroups(secondUserResponse.body, secondUser.id, secondUserGroups);

      const usersResponse = await scim.listUsers();
      const usersResponseBody = usersResponse.body;
      expectUserGroups(
        usersResponseBody.Resources.find(resource => resource.id === firstUser.id),
        firstUser.id,
        firstUserGroups,
      );
      expectUserGroups(
        usersResponseBody.Resources.find(resource => resource.id === secondUser.id),
        secondUser.id,
        secondUserGroups,
      );

      const firstFilteredUsersResponse = await scim.listUsers({
        filter: 'externalId eq "first-grouped-user"',
      });

      expect(firstFilteredUsersResponse.body.Resources).toHaveLength(1);
      expectUserGroups(firstFilteredUsersResponse.body.Resources[0], firstUser.id, firstUserGroups);

      const secondFilteredUsersResponse = await scim.listUsers({
        filter: 'externalId eq "second-grouped-user"',
      });
      expect(secondFilteredUsersResponse.body.Resources).toHaveLength(1);
      expectUserGroups(
        secondFilteredUsersResponse.body.Resources[0],
        secondUser.id,
        secondUserGroups,
      );
    });

    test.concurrent('get and paginate users', async () => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      await scim.createUser({
        ...newUserValues(),
        externalId: 'userA',
        userName: 'User A',
        emails: [{ primary: true, type: 'work', value: 'user-a@' + domain }],
      });
      await scim.createUser({
        ...newUserValues(),
        externalId: 'userB',
        userName: 'User B',
        emails: [{ primary: true, type: 'work', value: 'user-b@' + domain }],
      });
      await scim.createUser({
        ...newUserValues(),
        externalId: 'userC',
        userName: 'User C',
        emails: [{ primary: true, type: 'work', value: 'user-c@' + domain }],
      });

      let users = await scim.listUsers();
      const initialBody = users.body;
      expect(initialBody).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 3,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 3,
      });
      expect(initialBody.Resources).toHaveLength(3);
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'userA',
          userName: 'User A',
        }),
      );
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'userB',
          userName: 'User B',
        }),
      );
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'userC',
          userName: 'User C',
        }),
      );

      users = await scim.listUsers({
        count: '1',
      });
      let body = users.body;

      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 3,
      });
      expect(body.Resources[0]).toEqual(initialBody.Resources[0]);

      users = await scim.listUsers({
        count: '2',
      });
      body = users.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 2,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 3,
      });
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'userA',
          userName: 'User A',
        }),
      );
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'userB',
          userName: 'User B',
        }),
      );

      users = await scim.listUsers({
        startIndex: '2',
      });
      body = users.body;
      expect(body).toEqual({
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        Resources: expect.any(Array),
        itemsPerPage: 2,
        startIndex: 2,
        totalResults: 3,
      });
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'userB',
          userName: 'User B',
        }),
      );

      users = await scim.listUsers({
        startIndex: '3',
      });
      body = users.body;
      expect(body).toEqual({
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        Resources: expect.any(Array),
        itemsPerPage: 1,
        startIndex: 3,
        totalResults: 3,
      });
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'userC',
          userName: 'User C',
        }),
      );
    });
    test.concurrent('find by user name', async () => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      await scim.createUser({
        ...newUserValues(),
        externalId: 'userA',
        userName: 'User A',
        emails: [{ primary: true, type: 'work', value: 'user-a@' + domain }],
      });
      await scim.createUser({
        ...newUserValues(),
        externalId: 'userB',
        userName: 'User B',
        emails: [{ primary: true, type: 'work', value: 'user-b@' + domain }],
      });

      let response = await scim.listUsers({
        filter: 'userName eq "User A"',
      });
      let body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 1,
      });
      expect(body.Resources).toHaveLength(1);
      expect(body.Resources[0]).toMatchObject({
        externalId: 'userA',
        userName: 'User A',
      });

      response = await scim.listUsers({
        filter: 'userName eq "User B"',
      });
      body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 1,
      });
      expect(body.Resources).toHaveLength(1);
      expect(body.Resources[0]).toMatchObject({
        externalId: 'userB',
        userName: 'User B',
      });

      response = await scim.listUsers({
        filter: 'userName eq "User C"',
      });
      body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 0,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 0,
      });
      expect(body.Resources).toHaveLength(0);
    });
    test.concurrent('eq casing filtering is case insensitive', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scim = createScimTestkit({
        baseUrl,
        headers: {
          'Content-Type': 'application/scim+json',
          Authorization: 'Bearer ' + accessToken.privateAccessKey,
        },
      });

      const externalId = 'lower-case-user-name';
      const userName = 'HILDA';
      const email = 'lower-case-user-name@' + domain;

      await scim.createUser({
        ...newUserValues(),
        externalId,
        userName,
        emails: [{ primary: true, type: 'work', value: email }],
      });

      let response = await scim.listUsers({
        filter: `userName eq "hilda"`,
      });
      expect(response.body.Resources.at(0)?.userName).toEqual(userName);
      response = await scim.listUsers({
        filter: `userName eq "HILDA"`,
      });
      expect(response.body.Resources.at(0)?.userName).toEqual(userName);
      response = await scim.listUsers({
        filter: `userName eq "HiLdA"`,
      });
      expect(response.body.Resources.at(0)?.userName).toEqual(userName);
    });
    test.concurrent('find by external id', async () => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      await scim.createUser({
        ...newUserValues(),
        externalId: 'userA',
        userName: 'User A',
        emails: [{ primary: true, type: 'work', value: 'user-a@' + domain }],
      });
      await scim.createUser({
        ...newUserValues(),
        externalId: 'userB',
        userName: 'User B',
        emails: [{ primary: true, type: 'work', value: 'user-b@' + domain }],
      });

      let response = await scim.listUsers({
        filter: 'externalId eq "userA"',
      });
      let body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 1,
      });
      expect(body.Resources).toHaveLength(1);
      expect(body.Resources[0]).toMatchObject({
        externalId: 'userA',
        userName: 'User A',
      });

      response = await scim.listUsers({
        filter: 'externalId eq "userB"',
      });
      body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 1,
      });
      expect(body.Resources).toHaveLength(1);
      expect(body.Resources[0]).toMatchObject({
        externalId: 'userB',
        userName: 'User B',
      });

      response = await scim.listUsers({
        filter: 'externalId eq "userC"',
      });
      body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 0,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 0,
      });
      expect(body.Resources).toHaveLength(0);
    });
    test.concurrent('find by id', async () => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const userA = await scim
        .createUser({
          ...newUserValues(),
          externalId: 'userA',
          userName: 'User A',
          emails: [{ primary: true, type: 'work', value: 'user-a@' + domain }],
        })
        .then(r => r.body);
      const userB = await scim
        .createUser({
          ...newUserValues(),
          externalId: 'userB',
          userName: 'User B',
          emails: [{ primary: true, type: 'work', value: 'user-b@' + domain }],
        })
        .then(r => r.body);
      let response = await scim.listUsers({
        filter: `id eq "${userA.id}"`,
      });
      let body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 1,
      });
      expect(body.Resources).toHaveLength(1);
      expect(body.Resources[0]).toMatchObject({
        externalId: 'userA',
        userName: 'User A',
      });

      response = await scim.listUsers({
        filter: `id eq "${userB.id}"`,
      });
      body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 1,
      });
      expect(body.Resources).toHaveLength(1);
      expect(body.Resources[0]).toMatchObject({
        externalId: 'userB',
        userName: 'User B',
      });

      const groupResponse = await scim.listGroups({
        filter: `id eq "${crypto.randomUUID()}"`,
      });
      const groupBody = groupResponse.body;
      expect(groupBody).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 0,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 0,
      });
      expect(groupBody.Resources).toHaveLength(0);
    });
    test.concurrent('find by id insert non-uuid', async () => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      let response = await scim.listUsers({
        filter: 'id eq "asdasd "',
      });
      let body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 0,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 0,
      });
      expect(body.Resources).toHaveLength(0);
    });
  });
});

describe.concurrent('/Groups', () => {
  describe.concurrent('POST', () => {
    test.concurrent('create basic group without external id', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // First Okta tries to provision the group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
      });
      const postResponseBody = postResponse.body;
      expect(postResponseBody).toEqual({
        displayName: 'foobars',
        id: expect.any(String),
        meta: {
          resourceType: 'Group',
          created: expect.any(String),
          lastModified: expect.any(String),
          location: baseUrl + '/scim/v2/Groups/' + postResponseBody.id,
        },
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
      });
    });
    test.concurrent(
      'create with external id creates group with external id',
      async ({ expect }) => {
        const seed = initSeed();
        const owner = await seed.createOwner();
        const org = await owner.createOrg();
        await org.setFeatureFlag('scim', true);
        // currenlty this must exist for the endpoint to be functional
        await org.createOIDCIntegration();
        const accessToken = await org.createOrganizationAccessToken({
          permissions: ['scim:provision'],
          resources: { mode: ResourceAssignmentModeType.Granular },
        });
        const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

        const headers = {
          'Content-Type': 'application/scim+json',
          Authorization: scimAuthHeader,
        };
        const scim = createScimTestkit({ baseUrl, headers });

        const postResponse = await scim.createGroup({
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
          displayName: 'foobars',
          members: [],
          externalId: 'myExternalId',
        });
        const postResponseBody = postResponse.body;
        expect(postResponseBody).toMatchObject({
          displayName: 'foobars',
          id: expect.any(String),
          externalId: 'myExternalId',
          meta: {
            resourceType: 'Group',
          },
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        });
      },
    );
    test.concurrent('display name conflict yields correct error response', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
        externalId: 'myExternalId',
      });
      const conflictPostResponse = await scim.createGroup(
        {
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
          displayName: 'foobars',
          members: [],
          externalId: 'foobars',
        },
        { expectedStatus: 409 },
      );
      expect(conflictPostResponse.body).toMatchInlineSnapshot(`
          {
            detail: A SCIM group with the same display name already exists.,
            schemas: [
              urn:ietf:params:scim:api:messages:2.0:Error,
            ],
            status: 409,
          }
        `);
    });
    test.concurrent('external id conflict yields correct error response', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
        externalId: 'myExternalId',
      });
      const conflictPostResponse = await scim.createGroup(
        {
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
          displayName: 'foobars1',
          members: [],
          externalId: 'myExternalId',
        },
        { expectedStatus: 409 },
      );
      expect(conflictPostResponse.body).toMatchInlineSnapshot(`
          {
            detail: A SCIM group with the same external id already exists.,
            schemas: [
              urn:ietf:params:scim:api:messages:2.0:Error,
            ],
            status: 409,
          }
        `);
    });
  });
  describe.concurrent('PUT', () => {
    test.concurrent('non-existing', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      const putResponse = await scim.updateGroup(
        crypto.randomUUID(),
        {
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
          displayName: 'foobars',
          members: [],
        },
        { expectedStatus: 404 },
      );
      expect(putResponse.body).toMatchInlineSnapshot(`
        {
          detail: Group does not exist.,
          schemas: [
            urn:ietf:params:scim:api:messages:2.0:Error,
          ],
          status: 404,
        }
      `);
    });
    test.concurrent('update display name', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
      });
      const postResponseBody = postResponse.body;
      const putResponse = await scim.updateGroup(postResponseBody.id, {
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'iliketurtles',
        members: [],
      });
      expect(putResponse.body).toMatchObject({
        displayName: 'iliketurtles',
        id: postResponseBody.id,
        members: [],
        meta: {
          resourceType: 'Group',
        },
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
      });
    });
    // for more tests see flows
  });
  describe.concurrent('PATCH', () => {
    test.concurrent('non-existing', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      const putResponse = await scim.patchGroup(
        crypto.randomUUID(),
        {
          Operations: [
            {
              op: 'replace',
              path: 'displayName',
              value: 'ay',
            },
          ],
        },
        { expectedStatus: 404 },
      );
      expect(putResponse.body).toMatchInlineSnapshot(`
        {
          detail: Group does not exist.,
          schemas: [
            urn:ietf:params:scim:api:messages:2.0:Error,
          ],
          status: 404,
        }
      `);
    });
    test.concurrent('update display name (patch with path)', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // First Okta tries to provision the group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
      });
      const postResponseBody = postResponse.body;

      const putResponse = await scim.patchGroup(postResponseBody.id, {
        Operations: [
          {
            op: 'replace',
            path: 'displayName',
            value: 'ay',
          },
        ],
      });
      const putResponseBody = putResponse.body;
      expect(putResponseBody).toEqual({
        ...postResponseBody,
        displayName: 'ay',
        meta: {
          ...postResponseBody.meta,
          lastModified: expect.any(String),
        },
        // put always includes the member list
        members: [],
      });
    });
    test.concurrent('update display name (patch without path)', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // First Okta tries to provision the group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
      });
      const postResponseBody = postResponse.body;

      const putResponse = await scim.patchGroup(postResponseBody.id, {
        Operations: [
          {
            op: 'replace',
            value: {
              displayName: 'ay',
            },
          },
        ],
      });
      const putResponseBody = putResponse.body;
      expect(putResponseBody).toEqual({
        ...postResponseBody,
        displayName: 'ay',
        meta: {
          ...postResponseBody.meta,
          lastModified: expect.any(String),
        },
        // put always includes the member list
        members: [],
      });
    });
    test.concurrent('update display name conflict', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // First Okta tries to provision the group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
        externalId: 'my-external-id',
      });
      const postResponseBody = postResponse.body;

      const otherPostResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars1',
        members: [],
        externalId: 'newExternalId',
      });

      const putResponse = await scim.patchGroup(
        postResponseBody.id,
        {
          Operations: [
            {
              op: 'replace',
              value: {
                displayName: 'foobars1',
              },
            },
          ],
        },
        { expectedStatus: 409 },
      );
      expect(putResponse.body).toMatchInlineSnapshot(`
        {
          detail: Another group with the same display name already exists.,
          schemas: [
            urn:ietf:params:scim:api:messages:2.0:Error,
          ],
          status: 409,
        }
      `);
    });
    test.concurrent('update external id (patch with path)', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // First Okta tries to provision the group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
        externalId: 'my-external-id',
      });
      const postResponseBody = postResponse.body;

      const putResponse = await scim.patchGroup(postResponseBody.id, {
        Operations: [
          {
            op: 'replace',
            path: 'externalId',
            value: 'newExternalId',
          },
        ],
      });
      expect(putResponse.body).toEqual({
        ...postResponseBody,
        externalId: 'newExternalId',
        meta: {
          ...postResponseBody.meta,
          lastModified: expect.any(String),
        },
        // put always includes the member list
        members: [],
      });
    });
    test.concurrent('update external id (patch without path)', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // First Okta tries to provision the group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
        externalId: 'my-external-id',
      });
      const putResponse = await scim.patchGroup(postResponse.body.id, {
        Operations: [
          {
            op: 'replace',
            value: {
              externalId: 'newExternalId',
            },
          },
        ],
      });
      const putResponseBody = putResponse.body;
      expect(putResponseBody).toEqual({
        ...postResponse.body,
        externalId: 'newExternalId',
        meta: {
          ...postResponse.body.meta,
          lastModified: expect.any(String),
        },
        // put always includes the member list
        members: [],
      });
    });
    test.concurrent('update external id conflict', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // First Okta tries to provision the group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
        externalId: 'my-external-id',
      });
      const postResponseBody = postResponse.body;

      await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars1',
        members: [],
        externalId: 'newExternalId',
      });

      const putResponse = await scim.patchGroup(
        postResponseBody.id,
        {
          Operations: [
            {
              op: 'replace',
              value: {
                externalId: 'newExternalId',
              },
            },
          ],
        },
        { expectedStatus: 409 },
      );
      expect(putResponse.body).toMatchInlineSnapshot(`
        {
          detail: Another group with the same external id already exists.,
          schemas: [
            urn:ietf:params:scim:api:messages:2.0:Error,
          ],
          status: 409,
        }
      `);
    });
    test.concurrent('add single member', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // create group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
      });
      // create user

      const usersPostResponse = await scim.createUser({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: 'marty.mcfly@' + domain,
        name: { givenName: 'Marty', familyName: 'McFly' },
        emails: [{ primary: true, value: 'marty.mcfly@' + domain, type: 'work' }],
        displayName: 'Marty McFly',
        locale: 'en-US',
        externalId: 'userExternalId',
        groups: [],
        active: true,
      });
      const putResponse = await scim.patchGroup(postResponse.body.id, {
        Operations: [
          {
            op: 'add',
            path: 'members',
            value: [{ value: usersPostResponse.body.id }],
          },
        ],
      });
      expect(putResponse.body).toEqual({
        displayName: 'foobars',
        id: postResponse.body.id,
        members: [
          {
            $ref: baseUrl + '/scim/v2/Users/' + usersPostResponse.body.id,
            value: usersPostResponse.body.id,
          },
        ],
        meta: {
          ...postResponse.body.meta,
          lastModified: expect.any(String),
        },
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
      });
    });
    test.concurrent('add multiple members in batch', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // create group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
      });
      // create users

      const firstUsersPostResponse = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'user-a@' + domain }],
      });
      const secondUsersPostResponse = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'user-b@' + domain }],
      });

      const putResponse = await scim.patchGroup(postResponse.body.id, {
        Operations: [
          {
            op: 'add',
            path: 'members',
            value: [{ value: firstUsersPostResponse.body.id }],
          },
          {
            op: 'add',
            path: 'members',
            value: [{ value: secondUsersPostResponse.body.id }],
          },
        ],
      });
      expect(putResponse.body).toEqual({
        displayName: 'foobars',
        id: postResponse.body.id,
        members: expect.arrayContaining([
          {
            $ref: baseUrl + '/scim/v2/Users/' + firstUsersPostResponse.body.id,
            value: firstUsersPostResponse.body.id,
          },
          {
            $ref: baseUrl + '/scim/v2/Users/' + secondUsersPostResponse.body.id,
            value: secondUsersPostResponse.body.id,
          },
        ]),
        meta: {
          ...postResponse.body.meta,
          lastModified: expect.any(String),
        },
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
      });
    });
    test.concurrent('apply member add and remove operations in order', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scim = createScimTestkit({
        baseUrl,
        headers: {
          'Content-Type': 'application/scim+json',
          Authorization: 'Bearer ' + accessToken.privateAccessKey,
        },
      });
      const firstUser = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'user-a@' + domain }],
      });
      const secondUser = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'user-b@' + domain }],
      });
      const group = await scim.createGroup({
        ...newGroupValues(),
        members: [{ value: firstUser.body.id }],
      });

      const response = await scim.patchGroup(group.body.id, {
        Operations: [
          {
            op: 'remove',
            path: `members[value eq "${firstUser.body.id}"]`,
          },
          {
            op: 'add',
            path: 'members',
            value: [{ value: firstUser.body.id }],
          },
          {
            op: 'add',
            path: 'members',
            value: [{ value: secondUser.body.id }],
          },
          {
            op: 'remove',
            path: `members[value eq "${secondUser.body.id}"]`,
          },
        ],
      });

      expect(response.body.members).toEqual([
        {
          $ref: baseUrl + '/scim/v2/Users/' + firstUser.body.id,
          value: firstUser.body.id,
        },
      ]);
    });
    test.concurrent('remove single member', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // create group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
      });
      // create users

      const firstUsersPostResponse = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'user-a@' + domain }],
      });
      const secondUsersPostResponse = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'user-b@' + domain }],
      });

      await scim.patchGroup(postResponse.body.id, {
        Operations: [
          {
            op: 'add',
            path: 'members',
            value: [{ value: firstUsersPostResponse.body.id }],
          },
          {
            op: 'add',
            path: 'members',
            value: [{ value: secondUsersPostResponse.body.id }],
          },
        ],
      });

      const removeMembersPutResponse = await scim.patchGroup(postResponse.body.id, {
        Operations: [
          {
            op: 'remove',
            path: `members[value eq "${firstUsersPostResponse.body.id}"]`,
          },
        ],
      });

      expect(removeMembersPutResponse.body).toEqual({
        displayName: 'foobars',
        id: postResponse.body.id,
        members: [
          {
            $ref: baseUrl + '/scim/v2/Users/' + secondUsersPostResponse.body.id,
            value: secondUsersPostResponse.body.id,
          },
        ],
        meta: {
          resourceType: 'Group',
          created: expect.any(String),
          lastModified: expect.any(String),
          location: baseUrl + '/scim/v2/Groups/' + postResponse.body.id,
        },
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
      });
    });
    test.concurrent('remove multiple members using Entra ID request format', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scim = createScimTestkit({
        baseUrl,
        headers: {
          'Content-Type': 'application/scim+json',
          Authorization: 'Bearer ' + accessToken.privateAccessKey,
        },
      });
      const firstUser = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'user-a@' + domain }],
      });
      const secondUser = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'user-b@' + domain }],
      });
      const thirdUser = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'user-c@' + domain }],
      });
      const group = await scim.createGroup({
        ...newGroupValues(),
        members: [
          { value: firstUser.body.id },
          { value: secondUser.body.id },
          { value: thirdUser.body.id },
        ],
      });

      const response = await scim.patchGroup(group.body.id, {
        Operations: [
          {
            op: 'Remove',
            path: 'members',
            value: [{ value: firstUser.body.id }, { value: secondUser.body.id }],
          },
        ],
      });

      expect(response.body.members).toEqual([
        {
          $ref: baseUrl + '/scim/v2/Users/' + thirdUser.body.id,
          value: thirdUser.body.id,
        },
      ]);
    });
    test.concurrent('remove multiple members', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // create group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
      });

      // create users

      const firstUsersPostResponse = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'user-a@' + domain }],
      });
      const secondUsersPostResponse = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, type: 'work', value: 'user-a@' + domain }],
      });
      await scim.patchGroup(postResponse.body.id, {
        Operations: [
          {
            op: 'add',
            path: 'members',
            value: [{ value: firstUsersPostResponse.body.id }],
          },
          {
            op: 'add',
            path: 'members',
            value: [{ value: secondUsersPostResponse.body.id }],
          },
        ],
      });

      const removeMembersPutResponse = await scim.patchGroup(postResponse.body.id, {
        Operations: [
          {
            op: 'remove',
            path: `members[value eq "${firstUsersPostResponse.body.id}"]`,
          },
          {
            op: 'remove',
            path: `members[value eq "${secondUsersPostResponse.body.id}"]`,
          },
        ],
      });

      expect(removeMembersPutResponse.body).toEqual({
        displayName: 'foobars',
        id: postResponse.body.id,
        members: [],
        meta: {
          resourceType: 'Group',
          created: expect.any(String),
          lastModified: expect.any(String),
          location: baseUrl + '/scim/v2/Groups/' + postResponse.body.id,
        },
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
      });
    });
  });
  describe.concurrent('DELETE', () => {
    test.concurrent('delete non-existing group yields correct error response', async () => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      await scim.deleteGroup(crypto.randomUUID(), { expectedStatus: 404 });
    });
    test.concurrent('delete group succeeds', async () => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
      });
      await scim.deleteGroup(postResponse.body.id);
      await scim.getGroup(postResponse.body.id, { expectedStatus: 404 });
    });
  });
  describe.concurrent('GET', () => {
    test.concurrent(
      'lists members by default and excludes them when requested',
      async ({ expect }) => {
        const seed = initSeed();
        const owner = await seed.createOwner();
        const org = await owner.createOrg();
        await org.setFeatureFlag('scim', true);
        const oidc = await org.createOIDCIntegration();
        const domain = await oidc.registerFakeDomain();
        const accessToken = await org.createOrganizationAccessToken({
          permissions: ['scim:provision'],
          resources: { mode: ResourceAssignmentModeType.Granular },
        });
        const scim = createScimTestkit({
          baseUrl,
          headers: {
            'Content-Type': 'application/scim+json',
            Authorization: 'Bearer ' + accessToken.privateAccessKey,
          },
        });
        const user = await scim
          .createUser({
            ...newUserValues(),
            emails: [{ primary: true, type: 'work', value: 'listed-member@' + domain }],
          })
          .then(response => response.body);
        const group = await scim
          .createGroup({
            ...newGroupValues(),
            displayName: 'Group with listed member',
            members: [{ value: user.id }],
          })
          .then(response => response.body);
        const expectedMembers = [
          {
            value: user.id,
            $ref: baseUrl + '/scim/v2/Users/' + user.id,
          },
        ];

        const listResponse = await scim.listGroups();
        expect(listResponse.body.Resources).toContainEqual(
          expect.objectContaining({ id: group.id, members: expectedMembers }),
        );

        const filteredResponse = await scim.listGroups({
          filter: `id eq "${group.id}"`,
        });
        expect(filteredResponse.body.Resources[0]?.members).toEqual(expectedMembers);

        const excludedListResponse = await scim.listGroups({ excludedAttributes: 'members' });
        expect(excludedListResponse.body.Resources[0]).not.toHaveProperty('members');

        const excludedFilteredResponse = await scim.listGroups({
          filter: `id eq "${group.id}"`,
          excludedAttributes: 'members',
        });
        expect(excludedFilteredResponse.body.Resources[0]).not.toHaveProperty('members');
      },
    );

    test.concurrent('excludes members when requested', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: 'Bearer ' + accessToken.privateAccessKey,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const user = await scim
        .createUser({
          ...newUserValues(),
          emails: [{ primary: true, type: 'work', value: 'excluded-member@' + domain }],
        })
        .then(response => response.body);
      const group = await scim
        .createGroup({
          ...newGroupValues(),
          members: [{ value: user.id }],
        })
        .then(response => response.body);

      const groupResponse = await scim.getGroup(group.id);
      expect(groupResponse.body.members).toEqual([
        {
          value: user.id,
          $ref: baseUrl + '/scim/v2/Users/' + user.id,
        },
      ]);

      const url = new URL(`/scim/v2/Groups/${group.id}`, baseUrl);
      url.searchParams.set('excludedAttributes', 'members');
      const excludedResponse = await fetch(url, { headers });
      expect(excludedResponse.status).toBe(200);
      expect(await excludedResponse.json()).not.toHaveProperty('members');
    });

    test.concurrent('get and paginate groups', async () => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      await scim.createGroup({
        ...newGroupValues(),
        externalId: 'groupA',
        displayName: 'Group A',
      });
      await scim.createGroup({
        ...newGroupValues(),
        externalId: 'groupB',
        displayName: 'Group B',
      });
      await scim.createGroup({
        ...newGroupValues(),
        externalId: 'groupC',
        displayName: 'Group C',
      });

      let groups = await scim.listGroups();
      const initialBody = groups.body;
      expect(initialBody).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 3,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 3,
      });
      expect(initialBody.Resources).toHaveLength(3);
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'groupA',
          displayName: 'Group A',
        }),
      );
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'groupB',
          displayName: 'Group B',
        }),
      );
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'groupC',
          displayName: 'Group C',
        }),
      );

      groups = await scim.listGroups({
        count: '1',
      });
      let body = groups.body;

      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 3,
      });
      expect(body.Resources[0]).toEqual(initialBody.Resources[0]);

      groups = await scim.listGroups({
        count: '2',
      });
      body = groups.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 2,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 3,
      });
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'groupA',
          displayName: 'Group A',
        }),
      );
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'groupB',
          displayName: 'Group B',
        }),
      );

      groups = await scim.listGroups({
        startIndex: '2',
      });
      body = groups.body;
      expect(body).toEqual({
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        Resources: expect.any(Array),
        itemsPerPage: 2,
        startIndex: 2,
        totalResults: 3,
      });
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'groupB',
          displayName: 'Group B',
        }),
      );

      groups = await scim.listGroups({
        startIndex: '3',
      });
      body = groups.body;
      expect(body).toEqual({
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        Resources: expect.any(Array),
        itemsPerPage: 1,
        startIndex: 3,
        totalResults: 3,
      });
      expect(initialBody.Resources).toContainEqual(
        expect.objectContaining({
          externalId: 'groupC',
          displayName: 'Group C',
        }),
      );
    });
    test.concurrent('find by display name', async () => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      await scim.createGroup({
        ...newGroupValues(),
        externalId: 'groupA',
        displayName: 'Group A',
      });
      await scim.createGroup({
        ...newGroupValues(),
        externalId: 'groupB',
        displayName: 'Group B',
      });

      let response = await scim.listGroups({
        filter: 'displayName eq "Group A"',
      });
      let body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 1,
      });
      expect(body.Resources).toHaveLength(1);
      expect(body.Resources[0]).toMatchObject({
        externalId: 'groupA',
        displayName: 'Group A',
      });

      response = await scim.listGroups({
        filter: 'displayName eq "Group B"',
      });
      body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 1,
      });
      expect(body.Resources).toHaveLength(1);
      expect(body.Resources[0]).toMatchObject({
        externalId: 'groupB',
        displayName: 'Group B',
      });

      response = await scim.listGroups({
        filter: 'displayName eq "Group C"',
      });
      body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 0,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 0,
      });
      expect(body.Resources).toHaveLength(0);
    });
    test.concurrent('find by external id', async () => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      await scim.createGroup({
        ...newGroupValues(),
        externalId: 'groupA',
        displayName: 'Group A',
      });
      await scim.createGroup({
        ...newGroupValues(),
        externalId: 'groupB',
        displayName: 'Group B',
      });

      let response = await scim.listGroups({
        filter: 'externalId eq "groupA"',
      });
      let body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 1,
      });
      expect(body.Resources).toHaveLength(1);
      expect(body.Resources[0]).toMatchObject({
        externalId: 'groupA',
        displayName: 'Group A',
      });

      response = await scim.listGroups({
        filter: 'externalId eq "groupB"',
      });
      body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 1,
      });
      expect(body.Resources).toHaveLength(1);
      expect(body.Resources[0]).toMatchObject({
        externalId: 'groupB',
        displayName: 'Group B',
      });

      response = await scim.listGroups({
        filter: 'externalId eq "groupC"',
      });
      body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 0,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 0,
      });
      expect(body.Resources).toHaveLength(0);
    });
    test.concurrent('find by id', async () => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      const groupA = await scim
        .createGroup({
          ...newGroupValues(),
          externalId: 'groupA',
          displayName: 'Group A',
        })
        .then(r => r.body);
      const groupB = await scim
        .createGroup({
          ...newGroupValues(),
          externalId: 'groupB',
          displayName: 'Group B',
        })
        .then(r => r.body);

      let response = await scim.listGroups({
        filter: `id eq "${groupA.id}"`,
      });
      let body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 1,
      });
      expect(body.Resources).toHaveLength(1);
      expect(body.Resources[0]).toMatchObject({
        externalId: 'groupA',
        displayName: 'Group A',
      });

      response = await scim.listGroups({
        filter: `id eq "${groupB.id}"`,
      });
      body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 1,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 1,
      });
      expect(body.Resources).toHaveLength(1);
      expect(body.Resources[0]).toMatchObject({
        externalId: 'groupB',
        displayName: 'Group B',
      });

      response = await scim.listGroups({
        filter: `externalId eq "${crypto.randomUUID()}"`,
      });
      body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 0,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 0,
      });
      expect(body.Resources).toHaveLength(0);
    });
    test.concurrent('find by id insert non-uuid', async () => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });
      let response = await scim.listGroups({
        filter: 'id eq "asdasd "',
      });
      let body = response.body;
      expect(body).toEqual({
        Resources: expect.any(Array),
        itemsPerPage: 0,
        schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
        startIndex: 1,
        totalResults: 0,
      });
      expect(body.Resources).toHaveLength(0);
    });
  });
});

describe.concurrent('provider flows', () => {
  /**
   * These tests cover that happen on Okta side after performing certain actions
   * All these tests are for non Okta Integration network actions...
   */
  describe.concurrent('okta (custom app integrations)', () => {
    test.concurrent('provision group', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // First Okta tries to provision the group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
      });
      expect(postResponse.body).toMatchObject({
        displayName: 'foobars',
        id: expect.any(String),
        meta: {
          resourceType: 'Group',
        },
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
      });

      // after provisioning it seems to verify whether the group exists or not

      const getResponse = await scim.getGroup(postResponse.body.id);
      expect(getResponse.body).toMatchObject({
        ...postResponse.body,
        // Should be identical; but also has the empty members property
        members: [],
      });

      // then after the verification and lookup okta also sends a PUT...

      const putResponse = await scim.updateGroup(postResponse.body.id, {
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
      });
      expect(putResponse.body).toMatchObject({
        ...postResponse.body,
        meta: {
          ...postResponse.body.meta,
          lastModified: expect.any(String),
        },
        // Should be identical; but also has the empty members property
        members: [],
      });
    });
    test.concurrent('assign user that does not yet exist to group', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // First Okta tries to provision the group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
      });

      const externalUserId = '00u13w8ptpbdysgOl698';

      const usersPostResponse = await scim.createUser({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: 'marty.mcfly@' + domain,
        name: { givenName: 'Marty', familyName: 'McFly' },
        emails: [{ primary: true, value: 'marty.mcfly@' + domain, type: 'work' }],
        displayName: 'Marty McFly',
        locale: 'en-US',
        externalId: externalUserId,
        groups: [],
        active: true,
      });
      expect(usersPostResponse.body).toEqual({
        emails: [
          {
            primary: true,
            type: 'work',
            value: 'marty.mcfly@' + domain,
          },
        ],
        externalId: externalUserId,
        id: expect.any(String),
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
        userName: 'marty.mcfly@' + domain,
        active: true,
        groups: [],
        meta: {
          resourceType: 'User',
          created: expect.any(String),
          lastModified: expect.any(String),
          location: expect.stringContaining(baseUrl + '/scim/v2/Users/'),
        },
      });

      const putResponse = await scim.updateGroup(postResponse.body.id, {
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [{ value: usersPostResponse.body.id, display: null }],
      });
      expect(putResponse.body).toMatchObject({
        ...postResponse.body,
        meta: {
          ...postResponse.body.meta,
          lastModified: expect.any(String),
        },
        // Should be identical; but also has the empty members property
        members: [
          {
            $ref: baseUrl + '/scim/v2/Users/' + usersPostResponse.body.id,
            value: usersPostResponse.body.id,
          },
        ],
      });
    });
    test.concurrent(
      'remove user from the only group he is assigned on deactivates the user and removes him from all the group',
      // Context: https://devforum.okta.com/t/oin-scim-integration-and-removal-of-users-from-groups/31015
      async ({ expect }) => {
        const seed = initSeed();
        const owner = await seed.createOwner();
        const org = await owner.createOrg();
        await org.setFeatureFlag('scim', true);
        // currenlty this must exist for the endpoint to be functional
        const oidc = await org.createOIDCIntegration();
        const domain = await oidc.registerFakeDomain();
        const accessToken = await org.createOrganizationAccessToken({
          permissions: ['scim:provision'],
          resources: { mode: ResourceAssignmentModeType.Granular },
        });
        const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

        const headers = {
          'Content-Type': 'application/scim+json',
          Authorization: scimAuthHeader,
        };
        const scim = createScimTestkit({ baseUrl, headers });

        // create group

        const postResponse = await scim.createGroup({
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
          displayName: 'foobars',
          members: [],
        });

        // create user

        const externalUserId = '00u13w8ptpbdysgOl698';

        const usersPostResponse = await scim.createUser({
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
          userName: 'marty.mcfly@' + domain,
          name: { givenName: 'Marty', familyName: 'McFly' },
          emails: [{ primary: true, value: 'marty.mcfly@' + domain, type: 'work' }],
          displayName: 'Marty McFly',
          locale: 'en-US',
          externalId: externalUserId,
          groups: [],
          active: true,
        });

        const putGroupResponse = await scim.updateGroup(postResponse.body.id, {
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
          displayName: 'foobars',
          members: [{ value: usersPostResponse.body.id, display: null }],
        });

        // on okta we now remove the user from the group

        const putUserResponse = await scim.updateUser(usersPostResponse.body.id, {
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
          id: usersPostResponse.body.id,
          externalId: externalUserId,
          userName: 'marty.mcfly@' + domain,
          emails: [{ primary: true, type: 'work', value: 'marty.mcfly@' + domain }],
          meta: { resourceType: 'User' },
          active: false,
        });
        const putUserResponseBody = putUserResponse.body;

        expect(putUserResponseBody).toEqual({
          emails: [
            {
              primary: true,
              type: 'work',
              value: 'marty.mcfly@' + domain,
            },
          ],
          externalId: externalUserId,
          id: usersPostResponse.body.id,
          schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
          userName: 'marty.mcfly@' + domain,
          active: false,
          groups: [],
          meta: {
            resourceType: 'User',
            created: expect.any(String),
            lastModified: expect.any(String),
            location: baseUrl + '/scim/v2/Users/' + usersPostResponse.body.id,
          },
        });

        const { pool } = await seed.createDbConnection();
        const user = await pool
          .one(
            psql`
              SELECT "id", to_json("deactivated_at") as "deactivatedAt"
              FROM "users"
              WHERE
                "provisioned_by_organization_id" = ${org.organization.id}
                AND "external_id" = ${externalUserId}
            `,
          )
          .then(
            z.object({
              deactivatedAt: z.string().nullable(),
              id: z.uuid(),
            }).parse,
          );
        expect(user.deactivatedAt).not.toBeNull();
        // make sure that the user is also removed from all groups when deactivated
        const membershipCount = await pool
          .oneFirst(psql` SELECT COUNT(*) FROM "group_members" WHERE "user_id" = ${user.id}`)
          .then(z.number().parse);
        expect(membershipCount).toEqual(0);
      },
    );
    test.concurrent('rename group', async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      // currenlty this must exist for the endpoint to be functional
      await org.createOIDCIntegration();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      // First Okta tries to provision the group

      const postResponse = await scim.createGroup({
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'foobars',
        members: [],
      });

      // Okta uses a put request to update the display name
      // It also includes the whole "member" array, which is a bit annoying and expensive on our end as we cannot distinguish
      // whether this is a display name only update or whole member list update...

      const putResponse = await scim.updateGroup(postResponse.body.id, {
        schemas: ['urn:ietf:params:scim:schemas:core:2.0:Group'],
        displayName: 'something else',
        members: [],
      });
      expect(putResponse.body).toMatchObject({
        ...postResponse.body,
        displayName: 'something else',
        // Should be identical; but also has the empty members property
        members: [],
        meta: {
          ...postResponse.body.meta,
          lastModified: expect.any(String),
        },
      });
    });
  });
});

test.concurrent(
  'externalId (sub) conflict with existing OIDC user creates a pending adoption',
  async ({ expect }) => {
    const seed = initSeed();
    const owner = await seed.createOwner();
    const org = await owner.createOrg();
    await org.setFeatureFlag('scim', true);
    const { pool } = await seed.createDbConnection();
    const { oidcIntegration, registerFakeDomain } = await org.createOIDCIntegration();
    const domain = await registerFakeDomain();
    const supertokensStore = new SuperTokensStore(pool, new NoopLogger());

    // We gonna create an existing user that signed up via OIDC before.

    const subOrExternalId = 'iliketurtles';
    const email = 'marty.mcfly@' + domain;

    const supertokensUser = await supertokensStore.createOIDCUser({
      email,
      oidcIntegrationId: oidcIntegration.id,
      externalId: subOrExternalId,
    });
    const storage = await createStorage(seed.getPGConnectionString(), 1);

    try {
      await storage.ensureUserExists({
        emailTrusted: true,
        email,
        firstName: null,
        lastName: null,
        oidcIntegration: oidcIntegration,
        superTokensUserId: supertokensUser.userId,
      });

      // Now we gonna attempt to provision the user with the same sub/externalId via SCIM

      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      const scimUser = await scim.createUser({
        ...newUserValues(),
        externalId: subOrExternalId,
        emails: [{ primary: true, type: 'work', value: email }],
      });

      expect(
        await pool.oneFirst(psql`
          SELECT "provisioning_status"
          FROM "users"
          WHERE "id" = ${scimUser.body.id}
        `),
      ).toEqual('pendingConfirmation');

      const membersNeedingApproval = await execute({
        document: MembersBySCIMManagementConfirmationQuery,
        variables: {
          organizationId: org.organization.id,
          needsSCIMManagementConfirmation: true,
        },
        authToken: owner.ownerToken,
      }).then(r => r.expectNoGraphQLErrors());
      expect(
        membersNeedingApproval.organization?.members.edges.map(edge => edge.node.user),
      ).toEqual([
        {
          id: scimUser.body.id,
          provisionInfo: {
            provisioningStatus: 'pendingConfirmation',
          },
        },
      ]);
      expect(membersNeedingApproval.organization?.pendingSCIMManagementConfirmationsCount).toBe(1);

      const managementInput = {
        organization: { byId: org.organization.id },
        member: { byId: scimUser.body.id },
      };
      const unauthorizedErrors = await confirmSCIMManagementForMember(
        managementInput,
        accessToken.privateAccessKey,
      ).then(r => r.expectGraphQLErrors());

      expect(unauthorizedErrors).toMatchObject([
        {
          message: `No access (reason: "Missing permission for performing 'member:modify' on resource")`,
        },
      ]);

      const confirmation = await confirmSCIMManagementForMember(
        managementInput,
        owner.ownerToken,
      ).then(r => r.expectNoGraphQLErrors());

      expect(confirmation.confirmSCIMManagementForMember.ok?.confirmedMember.user).toMatchObject({
        id: scimUser.body.id,
        provisionInfo: {
          provisioningStatus: 'active',
        },
      });
      expect(
        await pool.oneFirst(psql`
          SELECT "provisioning_status"
          FROM "users"
          WHERE "id" = ${scimUser.body.id}
        `),
      ).toEqual('active');

      const membersAfterConfirmation = await execute({
        document: MembersBySCIMManagementConfirmationQuery,
        variables: {
          organizationId: org.organization.id,
          needsSCIMManagementConfirmation: true,
        },
        authToken: owner.ownerToken,
      }).then(r => r.expectNoGraphQLErrors());
      expect(membersAfterConfirmation.organization).toMatchObject({
        pendingSCIMManagementConfirmationsCount: 0,
        members: {
          edges: [],
        },
      });

      const repeatedConfirmation = await confirmSCIMManagementForMember(
        managementInput,
        owner.ownerToken,
      ).then(r => r.expectNoGraphQLErrors());

      expect(repeatedConfirmation.confirmSCIMManagementForMember).toEqual({
        ok: null,
        error: {
          message: 'Pending SCIM provisioning conflict not found.',
        },
      });
    } finally {
      await storage.destroy();
    }
  },
);

test.concurrent(
  'externalId (sub) conflict for OIDC user combined with userName (psql "users"."display_name") conflict for existing SCIM user yields correct error',
  async ({ expect }) => {
    const seed = initSeed();
    const owner = await seed.createOwner();
    const org = await owner.createOrg();
    await org.setFeatureFlag('scim', true);
    const { pool } = await seed.createDbConnection();
    const { oidcIntegration, registerFakeDomain } = await org.createOIDCIntegration();
    const domain = await registerFakeDomain();
    const supertokensStore = new SuperTokensStore(pool, new NoopLogger());

    // We gonna create an existing user that signed up via OIDC before.

    const externalId = 'iliketurtles';
    const email = 'marty.mcfly@' + domain;

    const supertokensUser = await supertokensStore.createOIDCUser({
      email,
      oidcIntegrationId: oidcIntegration.id,
      externalId,
    });
    const storage = await createStorage(seed.getPGConnectionString(), 1);
    try {
      await storage.ensureUserExists({
        emailTrusted: true,
        email,
        firstName: null,
        lastName: null,
        oidcIntegration: oidcIntegration,
        superTokensUserId: supertokensUser.userId,
      });

      // Now we gonna create some random unrelated scim user

      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const headers = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers });

      await scim.createUser({
        ...newUserValues(),
        userName: 'userA',
        emails: [{ primary: true, type: 'work', value: 'emmett.brown@' + domain }],
      });

      // Now we gonna attempt to provision and take over the OIDC user
      // The important thing is that the userName is shared!

      const conflictUserResponse = await scim.createUser(
        {
          ...newUserValues(),
          userName: 'userA',
          externalId,
          emails: [{ primary: true, type: 'work', value: email }],
        },
        { expectedStatus: 409 },
      );
      expect(conflictUserResponse.body).toMatchInlineSnapshot(`
      {
        detail: Another user with the same userName already exists.,
        schemas: [
          urn:ietf:params:scim:api:messages:2.0:Error,
        ],
        status: 409,
      }
    `);
    } finally {
      await storage.destroy();
    }
  },
);

test.concurrent('user cannot login via OIDC if SCIM user provisioning is required', async () => {
  const seed = initSeed();
  const owner = await seed.createOwner();
  const org = await owner.createOrg();
  await org.setFeatureFlag('scim', true);
  const oidc = await org.createOIDCIntegration();
  const domain = await oidc.registerFakeDomain();
  const email = 'marty.mcfly@' + domain;

  const oidcAuth = await oidc.createMockServerAndUpdateIntegrationEndpoints({
    userProvisioningRequired: true,
  });
  oidcAuth.setUser({
    email,
    userIdClaim: email,
  });

  let authPayload = await oidcAuth.runGetAuthorizationUrl();
  let signInUpResult = await oidcAuth.runSignInUp({
    state: authPayload.state,
  });
  invariant(signInUpResult.type === 'error', 'Expected sign in up to fail.');

  const accessToken = await org.createOrganizationAccessToken({
    permissions: ['scim:provision'],
    resources: { mode: ResourceAssignmentModeType.Granular },
  });
  const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;
  const headers = {
    'Content-Type': 'application/scim+json',
    Authorization: scimAuthHeader,
  };
  const scim = createScimTestkit({ baseUrl, headers });
  await scim.createUser({
    schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
    userName: email,
    name: { givenName: 'Marty', familyName: 'McFly' },
    emails: [{ primary: true, value: email, type: 'work' }],
    locale: 'en-US',
    externalId: email,
    active: true,
  });

  authPayload = await oidcAuth.runGetAuthorizationUrl();
  signInUpResult = await oidcAuth.runSignInUp({
    state: authPayload.state,
  });
  assertSignInUpSucceeded(signInUpResult, 'Expected sign in/up to succeed.');
});

test.concurrent(
  'organization admin can still sign in via non-oidc method even if login through the identity provider is enforced',
  async () => {
    const seed = initSeed();

    const domain =
      humanId({
        separator: '',
        capitalize: false,
      }) + '.local';

    const ownerEmail = 'admin@' + domain;

    const owner = await seed.createOwner(true, ownerEmail);
    const org = await owner.createOrg();
    await org.setFeatureFlag('scim', true);
    const oidcIntegration = await org.createOIDCIntegration();
    await oidcIntegration.registerFakeDomain(domain);
    await oidcIntegration.createMockServerAndUpdateIntegrationEndpoints({
      oidcForVerifiedDomainsRequired: true,
    });

    const response = await fetch(baseUrl + '/auth-api/signin', {
      method: 'POST',
      body: JSON.stringify({
        formFields: [
          { id: 'email', value: ownerEmail },
          { id: 'password', value: password },
        ],
      }),
      headers: {
        'Content-Type': 'application/json',
      },
    });

    expect(response.status).toEqual(200);
    const body = z
      .object({
        status: z.string(),
        user: z.object({ emails: z.array(z.string()) }),
      })
      .parse(await response.json());
    expect(body).toMatchObject({
      status: 'OK',
      user: {
        emails: [ownerEmail],
      },
    });
  },
);

test.concurrent(
  'organization admin cannot bypass provisioning enforced by another organization',
  async ({ expect }) => {
    const seed = initSeed();
    const domain =
      humanId({
        separator: '',
        capitalize: false,
      }) + '.local';
    const adminEmail = 'admin@' + domain;
    const admin = await seed.createOwner(true, adminEmail);
    await admin.createOrg();

    const enforcingOwner = await seed.createOwner();
    const enforcingOrg = await enforcingOwner.createOrg();
    await enforcingOrg.setFeatureFlag('scim', true);
    const oidc = await enforcingOrg.createOIDCIntegration();
    await oidc.registerFakeDomain(domain);
    await oidc.createMockServerAndUpdateIntegrationEndpoints({
      oidcForVerifiedDomainsRequired: true,
      userProvisioningRequired: true,
    });

    const response = await fetch(baseUrl + '/auth-api/signin', {
      method: 'POST',
      body: JSON.stringify({
        formFields: [
          { id: 'email', value: adminEmail },
          { id: 'password', value: password },
        ],
      }),
      headers: {
        'Content-Type': 'application/json',
      },
    });

    expect(response.status).toEqual(200);
    expect(await response.json()).toMatchObject({
      status: 'SIGN_IN_NOT_ALLOWED',
    });
  },
);

test.concurrent(
  'organization admin can still sign in via a linked email/password identity if provisioning is enforced',
  async ({ expect }) => {
    const seed = initSeed();
    const domain =
      humanId({
        separator: '',
        capitalize: false,
      }) + '.local';
    const ownerEmail = 'admin@' + domain;
    const owner = await seed.createOwner(true, ownerEmail);
    const org = await owner.createOrg();
    await org.setFeatureFlag('scim', true);
    const oidc = await org.createOIDCIntegration();
    await oidc.registerFakeDomain(domain);
    await oidc.createMockServerAndUpdateIntegrationEndpoints({
      oidcForVerifiedDomainsRequired: true,
      userProvisioningRequired: true,
    });

    const { pool } = await seed.createDbConnection();
    const supertokensStore = new SuperTokensStore(pool, new NoopLogger());
    const oidcIdentity = await supertokensStore.createOIDCUser({
      email: ownerEmail,
      externalId: crypto.randomUUID(),
      oidcIntegrationId: oidc.oidcIntegration.id,
    });
    const storage = await createStorage(seed.getPGConnectionString(), 1);

    try {
      const linkedUser = await storage.ensureUserExists({
        emailTrusted: true,
        email: ownerEmail,
        firstName: null,
        lastName: null,
        oidcIntegration: oidc.oidcIntegration,
        superTokensUserId: oidcIdentity.userId,
      });
      invariant(linkedUser.ok, 'Expected the OIDC identity to be linked to the owner.');

      await pool.query(psql`
        UPDATE "users"
        SET "supertoken_user_id" = ${oidcIdentity.userId}
        WHERE "id" = ${linkedUser.user.id}
      `);

      const response = await fetch(baseUrl + '/auth-api/signin', {
        method: 'POST',
        body: JSON.stringify({
          formFields: [
            { id: 'email', value: ownerEmail },
            { id: 'password', value: password },
          ],
        }),
        headers: {
          'Content-Type': 'application/json',
        },
      });

      expect(response.status).toEqual(200);
      expect(await response.json()).toMatchObject({
        status: 'OK',
        user: {
          emails: [ownerEmail],
        },
      });
    } finally {
      await storage.destroy();
    }
  },
);

test.concurrent(
  'provisioned user leverages groups for deriving the users authorization',
  async ({ expect }) => {
    const seed = initSeed();
    const owner = await seed.createOwner();
    const org = await owner.createOrg();
    await org.setFeatureFlag('scim', true);
    const oidc = await org.createOIDCIntegration();
    const oidcMock = await oidc.createMockServerAndUpdateIntegrationEndpoints();
    const domain = await oidc.registerFakeDomain();
    const accessToken = await org.createOrganizationAccessToken({
      permissions: ['scim:provision'],
      resources: { mode: ResourceAssignmentModeType.Granular },
    });
    const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

    const scimRequestHeaders = {
      'Content-Type': 'application/scim+json',
      Authorization: scimAuthHeader,
    };
    const scim = createScimTestkit({ baseUrl, headers: scimRequestHeaders });

    // create our user
    const email = 'demo@' + domain;
    const externalId = 'my-external-id';

    const createUserResponse = await scim.createUser({
      externalId,
      emails: [
        {
          primary: true,
          type: 'work',
          value: email,
        },
      ],
      userName: email,
    });
    const hiveUserId = createUserResponse.body.id;

    // create our group
    const createGroupResponse = await scim.createGroup({
      ...newGroupValues(),
      displayName: 'Test Group',
    });
    const groupId = createGroupResponse.body.id;

    // assign user to group
    const updateGroupResponse = await scim.updateGroup(groupId, {
      members: [{ value: hiveUserId }],
    });

    // create three projects so we can check whether the permissions apply
    const projects = [
      await org.createProject(),
      await org.createProject(),
      await org.createProject(),
    ] as const;

    // create a new role that only has access to the first project

    const createRoleResult = await createMemberRole(
      {
        name: 'Test Role',
        description: 'Bars',
        organization: { byId: org.organization.id },
        selectedPermissions: ['project:describe'],
      },
      owner.ownerToken,
    ).then(r => r.expectNoGraphQLErrors());
    invariant(!!createRoleResult.createMemberRole.ok, 'create member role should have succeeded');

    // add the new role as a group mapping

    const addGroupMappingResult = await addGroupMappingToGroup(
      {
        groupId,
        assignedResources: {
          mode: ResourceAssignmentModeType.Granular,
          projects: [
            {
              projectId: projects[0].project.id,
              targets: {
                mode: ResourceAssignmentModeType.All,
              },
            },
          ],
        },
        roleId: createRoleResult.createMemberRole.ok.createdMemberRole.id,
      },
      owner.ownerToken,
    ).then(r => r.expectNoGraphQLErrors());
    invariant(
      !!addGroupMappingResult.addGroupMappingToGroup.ok,
      'add group mapping should have succeeded',
    );

    oidcMock.setUser({
      email,
      userIdClaim: externalId,
    });

    let auth = await oidcMock.runGetAuthorizationUrl();
    const result = await oidcMock.runSignInUp({
      state: auth.state,
    });
    assertSignInUpSucceeded(result, 'expected sign in to succeed');

    // fetch all the projects the user has access to
    let projectsResult = await org.projects(result.accessToken);
    expect(projectsResult.length).toEqual(1);

    // grant the group access to more resources
    const addGroupMappingToGroupResult2 = await addGroupMappingToGroup(
      {
        groupId,
        roleId: createRoleResult.createMemberRole.ok.createdMemberRole.id,
        assignedResources: {
          mode: ResourceAssignmentModeType.Granular,
          projects: [
            {
              projectId: projects[1].project.id,
              targets: {
                mode: ResourceAssignmentModeType.All,
              },
            },
          ],
        },
      },
      owner.ownerToken,
    ).then(r => r.expectNoGraphQLErrors());
    invariant(
      !!addGroupMappingToGroupResult2.addGroupMappingToGroup.ok,
      'expected group mapping update to succeed',
    );

    // fetch all the projects the user has access to
    projectsResult = await org.projects(result.accessToken);
    expect(projectsResult.length).toEqual(2);

    const addGroupMappingToGroupResult3 = await addGroupMappingToGroup(
      {
        groupId,
        roleId: createRoleResult.createMemberRole.ok.createdMemberRole.id,
        assignedResources: {
          mode: ResourceAssignmentModeType.All,
        },
      },
      owner.ownerToken,
    ).then(r => r.expectNoGraphQLErrors());
    invariant(
      !!addGroupMappingToGroupResult3.addGroupMappingToGroup.ok,
      'expected group mapping update to succeed',
    );

    // fetch all the projects the user has access to
    projectsResult = await org.projects(result.accessToken);
    expect(projectsResult.length).toEqual(3);
  },
);

test.concurrent('disabled user is revoked access', async ({ expect }) => {
  const seed = initSeed();
  const owner = await seed.createOwner();
  const org = await owner.createOrg();
  await org.setFeatureFlag('scim', true);
  const oidc = await org.createOIDCIntegration();
  const oidcMock = await oidc.createMockServerAndUpdateIntegrationEndpoints();
  const domain = await oidc.registerFakeDomain();
  const accessToken = await org.createOrganizationAccessToken({
    permissions: ['scim:provision'],
    resources: { mode: ResourceAssignmentModeType.Granular },
  });
  const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

  const scimRequestHeaders = {
    'Content-Type': 'application/scim+json',
    Authorization: scimAuthHeader,
  };
  const scim = createScimTestkit({ baseUrl, headers: scimRequestHeaders });

  // create our user
  const email = 'demo@' + domain;
  const externalId = 'my-external-id';

  const createUserResponse = await scim.createUser({
    externalId,
    emails: [
      {
        primary: true,
        type: 'work',
        value: email,
      },
    ],
    userName: email,
  });
  const hiveUserId = createUserResponse.body.id;

  // create our group
  const createGroupResponse = await scim.createGroup({
    ...newGroupValues(),
    displayName: 'Test Group',
  });
  const groupId = createGroupResponse.body.id;

  // assign user to group
  await scim.updateGroup(groupId, {
    members: [{ value: hiveUserId }],
  });

  const createRoleResult = await createMemberRole(
    {
      name: 'Test Role',
      description: 'Bars',
      organization: { byId: org.organization.id },
      selectedPermissions: ['project:describe'],
    },
    owner.ownerToken,
  ).then(r => r.expectNoGraphQLErrors());
  invariant(!!createRoleResult.createMemberRole.ok, 'create member role should have succeeded');

  // add the new role as a group mapping
  const addGroupMappingResult = await addGroupMappingToGroup(
    {
      groupId,
      assignedResources: {
        mode: ResourceAssignmentModeType.All,
      },
      roleId: createRoleResult.createMemberRole.ok.createdMemberRole.id,
    },
    owner.ownerToken,
  ).then(r => r.expectNoGraphQLErrors());
  invariant(
    !!addGroupMappingResult.addGroupMappingToGroup.ok,
    'add group mapping should have succeeded',
  );

  oidcMock.setUser({
    email,
    userIdClaim: externalId,
  });

  let auth = await oidcMock.runGetAuthorizationUrl();
  let result = await oidcMock.runSignInUp({
    state: auth.state,
  });
  assertSignInUpSucceeded(result, 'expected sign in to succeed');

  // fetch all the projects the user has access to
  const projectsResult = await org.projects(result.accessToken);
  expect(projectsResult).toEqual([]);

  // disable the user
  await scim.updateUser(hiveUserId, {
    active: false,
  });

  // existing session is invalidated
  await expect(org.projects(result.accessToken)).rejects.toThrow(
    `No access (reason: \\"Missing permission for performing 'organization:describe' on resource\\")`,
  );

  auth = await oidcMock.runGetAuthorizationUrl();
  result = await oidcMock.runSignInUp({
    state: auth.state,
  });
  invariant(result.type === 'error', 'expected sign in to fail as the user was disabled');

  // reenable the user
  await scim.updateUser(hiveUserId, {
    active: true,
  });

  auth = await oidcMock.runGetAuthorizationUrl();
  result = await oidcMock.runSignInUp({
    state: auth.state,
  });
  assertSignInUpSucceeded(result, 'expected sign in to succeed after the user was re-enabled');
});

describe('Personal Access Tokens', () => {
  test.concurrent(
    'personal access token authorization scope is down-scoped by the group mapping permissions',
    async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const project = await org.createProject();
      const oidc = await org.createOIDCIntegration();
      const oidcMock = await oidc.createMockServerAndUpdateIntegrationEndpoints();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const scimRequestHeaders = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers: scimRequestHeaders });

      const userEmail = 'foo@' + domain;
      const user = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, value: userEmail, type: 'work' }],
      });
      const group = await scim.createGroup({
        ...newGroupValues(),
        members: [{ value: user.body.id }],
      });

      // Retrieve access token for the user
      oidcMock.setUser({
        email: userEmail,
        userIdClaim: user.body.externalId,
      });
      const auth = await oidcMock.runGetAuthorizationUrl();
      const authResult = await oidcMock.runSignInUp({
        state: auth.state,
      });
      assertSignInUpSucceeded(authResult, 'expected sign in to succeed');

      // Initially, the user should not be able to create any personal access token as he does not have sufficient permissions
      // assigned via the Group
      const createPersonalAccessTokenErrors = await createPersonalAccessToken(
        {
          organization: {
            byId: org.organization.id,
          },
          title: 'Foobars',
          description: 'noop',
          permissions: ['project:describe'],
          resources: { mode: ResourceAssignmentModeType.All },
        },
        authResult.accessToken,
      ).then(r => r.expectGraphQLErrors());
      expect(createPersonalAccessTokenErrors).toHaveLength(1);
      expect(createPersonalAccessTokenErrors[0].message).toMatchInlineSnapshot(
        `No access (reason: "Missing permission for performing 'personalAccessToken:modify' on resource")`,
      );

      // next we grant the user the permissions to create personal access tokens!
      const createRoleResult = await createMemberRole(
        {
          name: 'Test Role',
          description: 'Bars',
          organization: { byId: org.organization.id },
          selectedPermissions: ['personalAccessToken:modify'],
        },
        owner.ownerToken,
      ).then(r => r.expectNoGraphQLErrors());
      invariant(!!createRoleResult.createMemberRole.ok, 'create member role should have succeeded');

      const addGroupMappingResult = await addGroupMappingToGroup(
        {
          groupId: group.body.id,
          assignedResources: {
            mode: ResourceAssignmentModeType.All,
          },
          roleId: createRoleResult.createMemberRole.ok.createdMemberRole.id,
        },
        owner.ownerToken,
      ).then(r => r.expectNoGraphQLErrors());
      invariant(
        !!addGroupMappingResult.addGroupMappingToGroup.ok,
        'add group mapping should have succeeded',
      );

      let createPersonalAccessTokenResult = await createPersonalAccessToken(
        {
          organization: {
            byId: org.organization.id,
          },
          title: 'Foobars',
          description: 'noop',
          permissions: ['project:describe'],
          resources: { mode: ResourceAssignmentModeType.All },
        },
        authResult.accessToken,
      ).then(r => r.expectNoGraphQLErrors());

      invariant(
        !!createPersonalAccessTokenResult.createPersonalAccessToken.ok,
        'creating personal access token should have succeeded',
      );

      // WhoAmI representation should have no permissions as 'project:describe' is not assigned via a role
      expect(
        await fetchPermissions(
          createPersonalAccessTokenResult.createPersonalAccessToken.ok.privateAccessKey,
        ),
      ).toEqual([]);

      const projectResultErrors = await readProjectInfo(
        {
          organizationSlug: org.organization.slug,
          projectSlug: project.project.slug,
        },
        createPersonalAccessTokenResult.createPersonalAccessToken.ok.privateAccessKey,
      ).then(r => r.expectGraphQLErrors());
      expect(projectResultErrors).toHaveLength(1);
      expect(projectResultErrors[0].message).toMatchInlineSnapshot(
        `No access (reason: "Missing permission for performing 'project:describe' on resource")`,
      );

      // update member role to allow project describe
      let updateMemberRoleResult = await updateMemberRole(
        {
          name: 'Foo',
          description: 'Bars',
          memberRole: {
            byId: createRoleResult.createMemberRole.ok.createdMemberRole.id,
          },
          selectedPermissions: ['personalAccessToken:modify', 'project:describe'],
        },
        owner.ownerToken,
      ).then(r => r.expectNoGraphQLErrors());
      invariant(!!updateMemberRoleResult.updateMemberRole.ok, 'update member role should succeed');

      createPersonalAccessTokenResult = await createPersonalAccessToken(
        {
          organization: {
            byId: org.organization.id,
          },
          title: 'Foobars',
          description: 'noop',
          permissions: ['personalAccessToken:modify', 'project:describe'],
          resources: { mode: ResourceAssignmentModeType.All },
        },
        authResult.accessToken,
      ).then(r => r.expectNoGraphQLErrors());

      invariant(
        !!createPersonalAccessTokenResult.createPersonalAccessToken.ok,
        'creating personal access token should have succeeded',
      );

      // WhoAmI representation should have have permissions as 'project:describe' is assigned via the role
      expect(
        await fetchPermissions(
          createPersonalAccessTokenResult.createPersonalAccessToken.ok.privateAccessKey,
        ),
      ).toEqual([
        {
          level: 'PROJECT',
          resolvedPermissionGroups: [
            {
              permissions: [
                {
                  permission: {
                    id: 'project:describe',
                  },
                },
              ],
            },
          ],
          resolvedResourceIds: [org.organization.slug + '/*'],
        },
      ]);
      // reading the project should succeed
      let readProjectInfoResult = await readProjectInfo(
        {
          organizationSlug: org.organization.slug,
          projectSlug: project.project.slug,
        },
        createPersonalAccessTokenResult.createPersonalAccessToken.ok.privateAccessKey,
      ).then(r => r.expectNoGraphQLErrors());
      invariant(!!readProjectInfoResult.project, 'should be able to read the project.');

      // remove project:describe permissions
      updateMemberRoleResult = await updateMemberRole(
        {
          name: 'Foo',
          description: 'Bars',
          memberRole: {
            byId: createRoleResult.createMemberRole.ok.createdMemberRole.id,
          },
          selectedPermissions: ['personalAccessToken:modify'],
        },
        owner.ownerToken,
      ).then(r => r.expectNoGraphQLErrors());
      invariant(!!updateMemberRoleResult.updateMemberRole.ok, 'update member role should succeed');

      await seed.purgeOrganizationAccessTokenById(
        createPersonalAccessTokenResult.createPersonalAccessToken.ok.createdPersonalAccessToken.id,
      );

      expect(
        await fetchPermissions(
          createPersonalAccessTokenResult.createPersonalAccessToken.ok.privateAccessKey,
        ),
      ).toEqual([]);
      await readProjectInfo(
        {
          organizationSlug: org.organization.slug,
          projectSlug: project.project.slug,
        },
        createPersonalAccessTokenResult.createPersonalAccessToken.ok.privateAccessKey,
      ).then(r => r.expectGraphQLErrors());
    },
  );
  test.concurrent(
    'personal access token yields authorization scopes from multiple group mappings',
    async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const oidcMock = await oidc.createMockServerAndUpdateIntegrationEndpoints();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scimAuthHeader = 'Bearer ' + accessToken.privateAccessKey;

      const scimRequestHeaders = {
        'Content-Type': 'application/scim+json',
        Authorization: scimAuthHeader,
      };
      const scim = createScimTestkit({ baseUrl, headers: scimRequestHeaders });

      const userEmail = 'foo@' + domain;
      const user = await scim.createUser({
        ...newUserValues(),
        emails: [{ primary: true, value: userEmail, type: 'work' }],
      });
      const group = await scim.createGroup({
        ...newGroupValues(),
        members: [{ value: user.body.id }],
      });

      // Retrieve access token for the user
      oidcMock.setUser({
        email: userEmail,
        userIdClaim: user.body.externalId,
      });
      const auth = await oidcMock.runGetAuthorizationUrl();
      const authResult = await oidcMock.runSignInUp({
        state: auth.state,
      });
      assertSignInUpSucceeded(authResult, 'expected sign in to succeed');

      const project1 = await org.createProject();
      const project2 = await org.createProject();

      // next we grant the user the permissions to create personal access tokens!
      const createRoleResult = await createMemberRole(
        {
          name: 'Test Role',
          description: 'Bars',
          organization: { byId: org.organization.id },
          selectedPermissions: ['personalAccessToken:modify', 'project:describe'],
        },
        owner.ownerToken,
      ).then(r => r.expectNoGraphQLErrors());
      invariant(!!createRoleResult.createMemberRole.ok, 'create member role should have succeeded');

      const addGroupMappingResult1 = await addGroupMappingToGroup(
        {
          groupId: group.body.id,
          assignedResources: {
            mode: ResourceAssignmentModeType.Granular,
            projects: [
              {
                projectId: project1.project.id,
                targets: {
                  mode: ResourceAssignmentModeType.All,
                },
              },
            ],
          },
          roleId: createRoleResult.createMemberRole.ok.createdMemberRole.id,
        },
        owner.ownerToken,
      ).then(r => r.expectNoGraphQLErrors());
      invariant(
        !!addGroupMappingResult1.addGroupMappingToGroup.ok,
        'add group mapping should have succeeded',
      );
      const addGroupMappingResult2 = await addGroupMappingToGroup(
        {
          groupId: group.body.id,
          assignedResources: {
            mode: ResourceAssignmentModeType.Granular,
            projects: [
              {
                projectId: project2.project.id,
                targets: {
                  mode: ResourceAssignmentModeType.All,
                },
              },
            ],
          },
          roleId: createRoleResult.createMemberRole.ok.createdMemberRole.id,
        },
        owner.ownerToken,
      ).then(r => r.expectNoGraphQLErrors());
      invariant(
        !!addGroupMappingResult2.addGroupMappingToGroup.ok,
        'add group mapping should have succeeded',
      );

      const createPersonalAccessTokenResult = await createPersonalAccessToken(
        {
          organization: {
            byId: org.organization.id,
          },
          title: 'Foobars',
          description: 'noop',
          permissions: ['project:describe'],
          resources: { mode: ResourceAssignmentModeType.All },
        },
        authResult.accessToken,
      ).then(r => r.expectNoGraphQLErrors());

      invariant(
        !!createPersonalAccessTokenResult.createPersonalAccessToken.ok,
        'creating personal access token should have succeeded',
      );

      const permissionsResult = await fetchPermissions(
        createPersonalAccessTokenResult.createPersonalAccessToken.ok.privateAccessKey,
      );
      expect(permissionsResult).toHaveLength(2);
      expect(permissionsResult).toContainEqual({
        level: 'PROJECT',
        resolvedPermissionGroups: [
          {
            permissions: [
              {
                permission: {
                  id: 'project:describe',
                },
              },
            ],
          },
        ],
        resolvedResourceIds: [org.organization.slug + '/' + project1.project.slug],
      });
      expect(permissionsResult).toContainEqual({
        level: 'PROJECT',
        resolvedPermissionGroups: [
          {
            permissions: [
              {
                permission: {
                  id: 'project:describe',
                },
              },
            ],
          },
        ],
        resolvedResourceIds: [org.organization.slug + '/' + project2.project.slug],
      });
    },
  );
});

describe('provisioned user jail', () => {
  test.concurrent(
    'alternate identity with the same email does not take over a provisioned user or add organization membership',
    async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const provisioningOrg = await owner.createOrg();
      await provisioningOrg.setFeatureFlag('scim', true);
      const provisioningOIDC = await provisioningOrg.createOIDCIntegration();
      const domain = await provisioningOIDC.registerFakeDomain();
      const accessToken = await provisioningOrg.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scim = createScimTestkit({
        baseUrl,
        headers: {
          'Content-Type': 'application/scim+json',
          Authorization: `Bearer ${accessToken.privateAccessKey}`,
        },
      });
      const email = `alternate-identity@${domain}`;
      const scimUser = await scim.createUser({
        externalId: crypto.randomUUID(),
        emails: [{ primary: true, type: 'work', value: email }],
        userName: email,
      });
      const targetOwner = await seed.createOwner();
      const targetOrg = await targetOwner.createOrg();
      const { oidcIntegration: targetOIDC } = await targetOrg.createOIDCIntegration();
      const { pool } = await seed.createDbConnection();
      const supertokensStore = new SuperTokensStore(pool, new NoopLogger());
      const alternateIdentity = await supertokensStore.createOIDCUser({
        email,
        oidcIntegrationId: targetOIDC.id,
        externalId: crypto.randomUUID(),
      });
      const storage = await createStorage(seed.getPGConnectionString(), 1);

      try {
        const result = await storage.ensureUserExists({
          emailTrusted: true,
          email,
          firstName: null,
          lastName: null,
          oidcIntegration: targetOIDC,
          superTokensUserId: alternateIdentity.userId,
        });
        invariant(result.ok, 'Expected alternate identity sign-in to succeed.');

        expect(result.user.id).not.toBe(scimUser.body.id);
        expect(result.user.provisionedByOrganizationId).toBeNull();
        await expect(
          pool.oneFirst(psql`
            SELECT COUNT(*)
            FROM "users_linked_identities"
            WHERE "user_id" = ${scimUser.body.id}
              AND "identity_id" = ${alternateIdentity.userId}
          `),
        ).resolves.toBe(0);
        await expect(
          pool.oneFirst(psql`
            SELECT COUNT(*)
            FROM "organization_member"
            WHERE "organization_id" = ${targetOrg.organization.id}
              AND "user_id" = ${scimUser.body.id}
          `),
        ).resolves.toBe(0);
        await expect(
          pool.oneFirst(psql`
            SELECT COUNT(*)
            FROM "organization_member"
            WHERE "organization_id" = ${targetOrg.organization.id}
              AND "user_id" = ${result.user.id}
          `),
        ).resolves.toBe(1);
      } finally {
        await storage.destroy();
      }
    },
  );

  test.concurrent(
    'authentication provider does not synchronize email for a provisioned user',
    async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const { oidcIntegration, registerFakeDomain } = await org.createOIDCIntegration();
      const domain = await registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scim = createScimTestkit({
        baseUrl,
        headers: {
          'Content-Type': 'application/scim+json',
          Authorization: `Bearer ${accessToken.privateAccessKey}`,
        },
      });
      const email = `email-sync@${domain}`;
      const scimUser = await scim.createUser({
        externalId: crypto.randomUUID(),
        emails: [{ primary: true, type: 'work', value: email }],
        userName: email,
      });
      const storage = await createStorage(seed.getPGConnectionString(), 1);

      try {
        const provisionedUser = await storage.getUserById({ id: scimUser.body.id });
        invariant(provisionedUser?.superTokensUserId, 'Expected provisioned user identity.');

        const result = await storage.ensureUserExists({
          emailTrusted: true,
          email: `changed-email@${domain}`,
          firstName: null,
          lastName: null,
          oidcIntegration,
          superTokensUserId: provisionedUser.superTokensUserId,
        });
        invariant(result.ok, 'Expected existing identity sign-in to succeed.');

        expect(result.user.email).toBe(email);
        await expect(storage.getUserById({ id: scimUser.body.id })).resolves.toMatchObject({
          email,
        });
      } finally {
        await storage.destroy();
      }
    },
  );

  test.concurrent(
    'provisioned user cannot update their profile via GraphQL',
    async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const oidcMock = await oidc.createMockServerAndUpdateIntegrationEndpoints();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scim = createScimTestkit({
        baseUrl,
        headers: {
          'Content-Type': 'application/scim+json',
          Authorization: `Bearer ${accessToken.privateAccessKey}`,
        },
      });
      const email = `profile@${domain}`;
      const externalId = crypto.randomUUID();

      await scim.createUser({
        externalId,
        emails: [{ primary: true, type: 'work', value: email }],
        userName: email,
      });

      oidcMock.setUser({ email, userIdClaim: externalId });
      const auth = await oidcMock.runGetAuthorizationUrl();
      const signInResult = await oidcMock.runSignInUp({ state: auth.state });
      assertSignInUpSucceeded(signInResult, 'Expected sign in to succeed.');

      const result = await updateMe(
        {
          displayName: 'updated-display-name',
          fullName: 'Updated Full Name',
        },
        signInResult.accessToken,
      ).then(r => r.expectNoGraphQLErrors());
      expect(result.updateMe.ok).toEqual(null);
      expect(result.updateMe.error?.message).toEqual('Provisioned users can not be modified.');
    },
  );

  test.concurrent('provisioned user cannot create an organization', async ({ expect }) => {
    const seed = initSeed();
    const owner = await seed.createOwner();
    const org = await owner.createOrg();
    await org.setFeatureFlag('scim', true);
    const oidc = await org.createOIDCIntegration();
    const oidcMock = await oidc.createMockServerAndUpdateIntegrationEndpoints();
    const domain = await oidc.registerFakeDomain();
    const accessToken = await org.createOrganizationAccessToken({
      permissions: ['scim:provision'],
      resources: { mode: ResourceAssignmentModeType.Granular },
    });
    const scim = createScimTestkit({
      baseUrl,
      headers: {
        'Content-Type': 'application/scim+json',
        Authorization: `Bearer ${accessToken.privateAccessKey}`,
      },
    });
    const email = `create-organization@${domain}`;
    const externalId = crypto.randomUUID();

    await scim.createUser({
      externalId,
      emails: [{ primary: true, type: 'work', value: email }],
      userName: email,
    });

    oidcMock.setUser({ email, userIdClaim: externalId });
    const auth = await oidcMock.runGetAuthorizationUrl();
    const signInResult = await oidcMock.runSignInUp({ state: auth.state });
    assertSignInUpSucceeded(signInResult, 'Expected sign in to succeed.');

    const slug = `scim-${crypto.randomUUID()}`;
    const result = await createOrganization({ slug }, signInResult.accessToken).then(response =>
      response.expectNoGraphQLErrors(),
    );

    expect(result.createOrganization).toEqual({
      ok: null,
      error: {
        message: 'Provisioned users can not create organizations.',
        inputErrors: {
          slug: null,
        },
      },
    });
  });

  test.concurrent('provisioned user cannot leave an organization', async ({ expect }) => {
    const seed = initSeed();
    const owner = await seed.createOwner();
    const org = await owner.createOrg();
    await org.setFeatureFlag('scim', true);
    const oidc = await org.createOIDCIntegration();
    const oidcMock = await oidc.createMockServerAndUpdateIntegrationEndpoints();
    const domain = await oidc.registerFakeDomain();
    const accessToken = await org.createOrganizationAccessToken({
      permissions: ['scim:provision'],
      resources: { mode: ResourceAssignmentModeType.Granular },
    });
    const scim = createScimTestkit({
      baseUrl,
      headers: {
        'Content-Type': 'application/scim+json',
        Authorization: `Bearer ${accessToken.privateAccessKey}`,
      },
    });
    const email = `leave-organization@${domain}`;
    const externalId = crypto.randomUUID();

    const scimUser = await scim.createUser({
      externalId,
      emails: [{ primary: true, type: 'work', value: email }],
      userName: email,
    });

    oidcMock.setUser({ email, userIdClaim: externalId });
    const auth = await oidcMock.runGetAuthorizationUrl();
    const signInResult = await oidcMock.runSignInUp({ state: auth.state });
    assertSignInUpSucceeded(signInResult, 'Expected sign in to succeed.');

    const result = await leaveOrganization(
      { organizationSlug: org.organization.slug },
      signInResult.accessToken,
    ).then(response => response.expectNoGraphQLErrors());

    expect(result.leaveOrganization).toEqual({
      ok: null,
      error: {
        message: 'Provisioned users can not leave organizations.',
      },
    });
    expect(await org.members()).toContainEqual(
      expect.objectContaining({
        user: expect.objectContaining({ id: scimUser.body.id }),
      }),
    );
  });

  test.concurrent(
    'provisioned user cannot join an organization via invitation',
    async ({ expect }) => {
      const seed = initSeed();
      const provisioningOwner = await seed.createOwner();
      const provisioningOrg = await provisioningOwner.createOrg();
      await provisioningOrg.setFeatureFlag('scim', true);
      const oidc = await provisioningOrg.createOIDCIntegration();
      const oidcMock = await oidc.createMockServerAndUpdateIntegrationEndpoints();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await provisioningOrg.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scim = createScimTestkit({
        baseUrl,
        headers: {
          'Content-Type': 'application/scim+json',
          Authorization: `Bearer ${accessToken.privateAccessKey}`,
        },
      });
      const targetOwner = await seed.createOwner();
      const targetOrg = await targetOwner.createOrg();
      const { project } = await targetOrg.createProject();
      const email = `join-organization@${domain}`;
      const externalId = crypto.randomUUID();
      await scim.createUser({
        externalId,
        emails: [{ primary: true, type: 'work', value: email }],
        userName: email,
      });
      oidcMock.setUser({ email, userIdClaim: externalId });
      const auth = await oidcMock.runGetAuthorizationUrl();
      const signInResult = await oidcMock.runSignInUp({ state: auth.state });
      assertSignInUpSucceeded(signInResult, 'Expected sign in to succeed.');
      const resources = {
        mode: ResourceAssignmentModeType.Granular,
        projects: [
          {
            projectId: project.id,
            targets: { mode: ResourceAssignmentModeType.Granular, targets: [] },
          },
        ],
      };
      const invitationResult = await inviteToOrganization(
        {
          organization: { bySelector: { organizationSlug: targetOrg.organization.slug } },
          email,
          memberRoleId: targetOrg.organization.owner.role.id,
          resources,
        },
        targetOwner.ownerToken,
      ).then(response => response.expectNoGraphQLErrors());
      invariant(
        !!invitationResult.inviteToOrganizationByEmail.ok,
        'expected invitation to succeed',
      );

      const result = await joinOrganization(
        invitationResult.inviteToOrganizationByEmail.ok.createdOrganizationInvitation.code,
        signInResult.accessToken,
      ).then(response => response.expectNoGraphQLErrors());

      expect(result.joinOrganization).toEqual({
        __typename: 'OrganizationInvitationError',
        message: 'Provisioned users can not join any other organization.',
      });
    },
  );

  test.concurrent(
    'organization ownership transfer cannot be requested for a provisioned user',
    async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scim = createScimTestkit({
        baseUrl,
        headers: {
          'Content-Type': 'application/scim+json',
          Authorization: `Bearer ${accessToken.privateAccessKey}`,
        },
      });
      const email = `request-ownership-transfer@${domain}`;
      const scimUser = await scim.createUser({
        externalId: crypto.randomUUID(),
        emails: [{ primary: true, type: 'work', value: email }],
        userName: email,
      });

      const result = await requestOrganizationTransfer(
        {
          organizationSlug: org.organization.slug,
          userId: scimUser.body.id,
        },
        owner.ownerToken,
      ).then(response => response.expectNoGraphQLErrors());

      expect(result.requestOrganizationTransfer).toEqual({
        ok: null,
        error: { message: 'Can not transfer ownership to a provisioned user.' },
      });
    },
  );

  test.concurrent('provisioned user cannot be removed from an organization', async ({ expect }) => {
    const seed = initSeed();
    const owner = await seed.createOwner();
    const org = await owner.createOrg();
    await org.setFeatureFlag('scim', true);
    const oidc = await org.createOIDCIntegration();
    const domain = await oidc.registerFakeDomain();
    const accessToken = await org.createOrganizationAccessToken({
      permissions: ['scim:provision'],
      resources: { mode: ResourceAssignmentModeType.Granular },
    });
    const scim = createScimTestkit({
      baseUrl,
      headers: {
        'Content-Type': 'application/scim+json',
        Authorization: `Bearer ${accessToken.privateAccessKey}`,
      },
    });
    const email = `remove-member@${domain}`;
    const scimUser = await scim.createUser({
      externalId: crypto.randomUUID(),
      emails: [{ primary: true, type: 'work', value: email }],
      userName: email,
    });

    const [error] = await deleteOrganizationMember(
      {
        organizationSlug: org.organization.slug,
        userId: scimUser.body.id,
      },
      owner.ownerToken,
    ).then(response => response.expectGraphQLErrors());

    expect(error.message).toBe('Provisioned users can not be removed from organizations.');
    await expect(org.members()).resolves.toContainEqual(
      expect.objectContaining({
        user: expect.objectContaining({ id: scimUser.body.id }),
      }),
    );
    await expect(scim.getUser(scimUser.body.id)).resolves.toMatchObject({
      status: 200,
      body: expect.objectContaining({ id: scimUser.body.id }),
    });
  });

  test.concurrent(
    'provisioned user cannot be assigned a direct role or resources',
    async ({ expect }) => {
      const seed = initSeed();
      const owner = await seed.createOwner();
      const org = await owner.createOrg();
      await org.setFeatureFlag('scim', true);
      const oidc = await org.createOIDCIntegration();
      const domain = await oidc.registerFakeDomain();
      const accessToken = await org.createOrganizationAccessToken({
        permissions: ['scim:provision'],
        resources: { mode: ResourceAssignmentModeType.Granular },
      });
      const scim = createScimTestkit({
        baseUrl,
        headers: {
          'Content-Type': 'application/scim+json',
          Authorization: `Bearer ${accessToken.privateAccessKey}`,
        },
      });
      const email = `assign-member-role@${domain}`;
      const scimUser = await scim.createUser({
        externalId: crypto.randomUUID(),
        emails: [{ primary: true, type: 'work', value: email }],
        userName: email,
      });
      const { project } = await org.createProject();
      const role = org.organization.owner.role;
      const result = await assignMemberRole(
        {
          organization: { bySelector: { organizationSlug: org.organization.slug } },
          member: { byId: scimUser.body.id },
          memberRole: { byId: role.id },
          resources: {
            mode: ResourceAssignmentModeType.Granular,
            projects: [
              {
                projectId: project.id,
                targets: { mode: ResourceAssignmentModeType.Granular, targets: [] },
              },
            ],
          },
        },
        owner.ownerToken,
      ).then(response => response.expectNoGraphQLErrors());

      expect(result.assignMemberRole).toEqual({
        ok: null,
        error: { message: 'Provisioned users can not be modified.' },
      });
    },
  );
});

describe.concurrent('audit logs', () => {
  test.concurrent('records successful SCIM mutations', async ({ expect }) => {
    const seed = initSeed();
    const owner = await seed.createOwner();
    const org = await owner.createOrg();
    await org.setFeatureFlag('scim', true);
    const { registerFakeDomain } = await org.createOIDCIntegration();
    const domain = await registerFakeDomain();
    const accessToken = await org.createOrganizationAccessToken({
      permissions: ['scim:provision'],
      resources: { mode: ResourceAssignmentModeType.Granular },
    });
    const scim = createScimTestkit({
      baseUrl,
      headers: {
        'Content-Type': 'application/scim+json',
        Authorization: `Bearer ${accessToken.privateAccessKey}`,
      },
    });

    const user = await scim.createUser({
      ...newUserValues(),
      emails: [{ primary: true, value: `marty@${domain}`, type: 'work' }],
    });
    await scim.updateUser(user.body.id, { active: false });

    const group = await scim.createGroup(newGroupValues());
    await scim.updateGroup(group.body.id, { displayName: crypto.randomUUID() });
    await scim.deleteGroup(group.body.id);

    const auditLogs = await clickHouseQuery<{ eventAction: string }>(`
      SELECT event_action AS "eventAction"
      FROM audit_logs
      WHERE organization_id = '${org.organization.id}'
        AND event_action LIKE 'SCIM_%'
    `);

    expect(auditLogs.data.map(log => log.eventAction).sort()).toEqual([
      'SCIM_GROUP_CREATED',
      'SCIM_GROUP_DELETED',
      'SCIM_GROUP_UPDATED',
      'SCIM_USER_CREATED',
      'SCIM_USER_UPDATED',
    ]);
  });
});

test.concurrent('member:modify does not grant access to SCIM endpoints', async ({ expect }) => {
  const seed = initSeed();
  const owner = await seed.createOwner();
  const org = await owner.createOrg();
  await org.setFeatureFlag('scim', true);
  await org.createOIDCIntegration();
  const accessToken = await org.createOrganizationAccessToken({
    permissions: ['member:modify'],
    resources: { mode: ResourceAssignmentModeType.Granular },
  });
  const scim = createScimTestkit({
    baseUrl,
    headers: {
      Authorization: `Bearer ${accessToken.privateAccessKey}`,
    },
  });

  const response = await scim.listUsers(undefined, { expectedStatus: 401 });

  expect(response.body).toEqual({
    schemas: ['urn:ietf:params:scim:api:messages:2.0:Error'],
    detail: 'Invalid permissions for performing scim operations.',
    status: 401,
  });
});
