import { idOf } from './ids';
import type { Duration, Policy, PolicyRule } from './types';
import type { OrganizationNode, ProjectNode } from './world';

export type PolicyNode = {
  id: string;
  rules: readonly PolicyRule[];
  updated: Duration;
  allowOverrides: boolean;
};

type Owner = OrganizationNode | ProjectNode;

const held = new WeakMap<Owner, PolicyNode | null>();

const at = (owner: Owner) =>
  'organization' in owner ? `${owner.organization.data.slug}/${owner.data.slug}` : owner.data.slug;

const node = (owner: Owner, policy: Policy): PolicyNode => ({
  id: idOf('policy', at(owner)),
  rules: policy.rules,
  updated: policy.updated,
  allowOverrides: policy.allowOverrides !== false,
});

/** An organization's or a project's own schema policy, as a mutation left it. */
export function policyOf(owner: Owner): PolicyNode | null {
  let policy = held.get(owner);
  if (policy === undefined) {
    policy = owner.data.policy ? node(owner, owner.data.policy) : null;
    held.set(owner, policy);
  }
  return policy;
}

export function setPolicy(
  owner: Owner,
  rules: readonly PolicyRule[],
  allowOverrides = true,
): PolicyNode {
  const policy = node(owner, { rules, updated: {}, allowOverrides });
  held.set(owner, policy);
  return policy;
}
