import type { OrganizationNode } from './world';

export type Integrations = { slack: boolean; github: string[] | null };

const held = new WeakMap<OrganizationNode, Integrations>();

/** What an organization has connected, which a mutation can disconnect. */
export function integrationsOf(organization: OrganizationNode): Integrations {
  let integrations = held.get(organization);
  if (!integrations) {
    const written = organization.data.integrations;
    integrations = {
      slack: written?.slack === true,
      github: written?.github ? [...written.github] : null,
    };
    held.set(organization, integrations);
  }
  return integrations;
}
