import { graphql } from '../__generated__';
import type { ShellPlacesQuery, ShellQuery } from '../__generated__/graphql';
import type {
  NavigatorOrganization,
  NavigatorProject,
} from '../../components/navigation/navigator/navigator';
import { planNames } from '../labels';
import { placeWords } from '../places';
import { timeAgo } from './format';

/** Who is signed in and the organizations they belong to. */
export const ShellDocument = graphql(`
  query Shell {
    me {
      id
      displayName
      email
    }
    organizations {
      nodes {
        id
        slug
        plan
        me {
          id
          isOwner
          role {
            id
            name
          }
        }
      }
    }
  }
`);

/** One organization's projects, targets and graphs, for the Navigator and search. */
export const ShellPlacesDocument = graphql(`
  query ShellPlaces($organizationSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      slug
      projects {
        edges {
          node {
            id
            slug
            targets {
              edges {
                node {
                  id
                  slug
                  latestSchemaVersion {
                    id
                    date
                  }
                  contracts {
                    edges {
                      node {
                        id
                        contractName
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`);

export const toUser = (data: ShellQuery | undefined) => ({
  name: data?.me.displayName ?? '',
  email: data?.me.email ?? '',
});

/** The organizations as the Navigator and the user menu list them. */
export const toMemberships = (data: ShellQuery | undefined): NavigatorOrganization[] =>
  (data?.organizations.nodes ?? []).map(organization => ({
    name: organization.slug,
    plan: planNames[organization.plan],
    role: organization.me?.isOwner ? placeWords.owner : organization.me?.role.name,
  }));

/** An organization's projects as the Navigator's columns take them, each row with its address. */
export function toNavigatorProjects(
  data: ShellPlacesQuery | undefined,
  now: Date,
): NavigatorProject[] {
  const organization = data?.organizationBySlug;
  if (!organization) {
    return [];
  }
  return organization.projects.edges.map(({ node: project }) => {
    const projectHref = `#/${organization.slug}/${project.slug}`;
    return {
      name: project.slug,
      href: projectHref,
      targets: project.targets.edges.map(({ node: target }) => {
        const note = target.latestSchemaVersion
          ? timeAgo(target.latestSchemaVersion.date, now)
          : undefined;
        const href = `${projectHref}/${target.slug}`;
        return {
          name: target.slug,
          note,
          href,
          graphs: [
            { name: 'default', note, href: `${href}?graph=default` },
            ...target.contracts.edges.map(({ node: contract }) => ({
              name: contract.contractName,
              contract: true,
              note: placeWords.contract,
              href: `${href}?graph=${contract.contractName}`,
            })),
          ],
        };
      }),
    };
  });
}
