import { parse } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');

const Seen = parse(/* GraphQL */ `
  query Seen($slug: String!) {
    me {
      email
    }
    organizations {
      nodes {
        slug
      }
    }
    organization(reference: { bySelector: { organizationSlug: $slug } }) {
      viewerCanDelete
      viewerCanSeeMembers
      viewerCanExportAuditLogs
      projects {
        edges {
          node {
            slug
            viewerCanCreateTarget
            targets {
              edges {
                node {
                  slug
                  viewerCanViewLaboratory
                  viewerCanModifySettings
                }
              }
            }
          }
        }
      }
    }
  }
`);

type Seen = {
  me: { email: string };
  organizations: { nodes: Array<{ slug: string }> };
  organization: {
    viewerCanDelete: boolean;
    viewerCanSeeMembers: boolean;
    viewerCanExportAuditLogs: boolean;
    projects: {
      edges: Array<{
        node: {
          slug: string;
          viewerCanCreateTarget: boolean;
          targets: {
            edges: Array<{
              node: {
                slug: string;
                viewerCanViewLaboratory: boolean;
                viewerCanModifySettings: boolean;
              };
            }>;
          };
        };
      }>;
    };
  } | null;
};

function seenBy(viewer: string, slug: string) {
  const nectar = createNectar({ now, viewer });
  const result = nectar.query<Seen>(Seen, { slug });
  expect(result.errors).toBeUndefined();
  const organization = result.data?.organization;
  const projects = (organization?.projects.edges ?? []).map(edge => edge.node);
  return {
    organization,
    projects: projects.map(project => project.slug),
    project: (name: string) => projects.find(project => project.slug === name),
    labs: (name: string) =>
      (projects.find(project => project.slug === name)?.targets.edges ?? [])
        .filter(edge => edge.node.viewerCanViewLaboratory)
        .map(edge => edge.node.slug),
  };
}

test('a role given two targets reaches those targets and nothing else', () => {
  const kai = seenBy('kai', 'acme');
  expect(kai.projects).toEqual(['storefront-api']);
  expect(kai.labs('storefront-api')).toEqual(['production', 'staging']);
  expect(kai.organization?.viewerCanDelete).toBe(false);
});

test('a member given no project still has the organization, with nothing in it', () => {
  const kim = seenBy('kim', 'acme');
  expect(kim.organization).not.toBeNull();
  expect(kim.projects).toEqual([]);
});

test('the owner may do everything, whatever their role says', () => {
  const ines = seenBy('ines', 'northwind');
  expect(ines.organization?.viewerCanDelete).toBe(true);
  expect(ines.project('orders')?.viewerCanCreateTarget).toBe(true);
});

test('a member SCIM manages gets what their groups are mapped to, not their own role', () => {
  // Omar's own role reaches shipping's production only; the Shipping team group reaches all of shipping.
  const omar = seenBy('omar', 'northwind');
  expect(omar.projects).toEqual(['shipping']);
  expect(omar.labs('shipping')).toEqual(['production', 'staging', 'development']);

  // Both of the Compliance group's roles count.
  const greta = seenBy('greta', 'northwind');
  expect(greta.organization?.viewerCanExportAuditLogs).toBe(true);
  expect(greta.projects).toEqual(['orders', 'shipping']);
});

test('SCIM does not decide for a member until someone confirms it, and decides nothing once they are turned off', () => {
  expect(seenBy('chidi', 'northwind').projects).toEqual(['orders', 'shipping']);

  const petra = seenBy('petra', 'northwind');
  expect(petra.projects).toEqual([]);
  expect(petra.organization?.viewerCanSeeMembers).toBe(false);
});

test('viewing as someone else answers as them and tells whoever subscribed', () => {
  const nectar = createNectar({ now });
  let told = 0;
  nectar.subscribe(() => told++);
  nectar.viewAs('lena');

  const data = nectar.query<Seen>(Seen, { slug: 'acme' }).data;
  expect(told).toBe(1);
  expect(nectar.viewer()).toBe('lena');
  expect(data?.me.email).toBe('lena@example.com');
  expect(data?.organizations.nodes.map(node => node.slug)).toEqual(['acme', 'tidewater']);
  expect(nectar.viewers('acme').map(one => one.person)).toContain('lena');
});
