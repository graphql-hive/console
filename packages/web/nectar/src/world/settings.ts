import { hash, idOf, nextOf } from './ids';
import type { ContractNode } from './lab';
import { ago } from './time';
import type { ProjectNode, TargetNode } from './world';

/** When a breaking change only counts if something still uses what it breaks. */
export type Conditional = {
  isEnabled: boolean;
  /** How many days of usage are looked at. */
  period: number;
  breakingChangeFormula: 'PERCENTAGE' | 'REQUEST_COUNT';
  percentage: number;
  requestCount: number;
  /** The targets whose usage is looked at. */
  targets: TargetNode[];
  excludedClients: string[];
  excludedAppDeployments: string[];
};

export type TargetSettings = {
  graphqlEndpointUrl: string | null;
  failDiffOnDangerousChange: boolean;
  failAllDangerousChanges: boolean;
  failDangerousChangeTypes: string[];
  allowSchemaCheckSelfApproval: boolean;
  forcedLegacyComposition: boolean;
  /** Left out until it is set, when the project's is used. */
  baseSchema?: string | null;
  conditional: Conditional;
};

const targets = new WeakMap<TargetNode, TargetSettings>();

/** A target's settings, which a mutation changes in place. They start at the API's defaults. */
export function settingsOf(target: TargetNode, inProject: readonly TargetNode[]): TargetSettings {
  let settings = targets.get(target);
  if (!settings) {
    const written = target.data.settings ?? {};
    settings = {
      graphqlEndpointUrl: written.endpoint ?? null,
      failDiffOnDangerousChange: written.failDangerous === true,
      failAllDangerousChanges: true,
      failDangerousChangeTypes: [],
      allowSchemaCheckSelfApproval: written.selfApproval === true,
      forcedLegacyComposition: false,
      conditional: {
        isEnabled: written.conditional != null,
        period: written.conditional?.period ?? 30,
        breakingChangeFormula:
          written.conditional?.requestCount == null ? 'PERCENTAGE' : 'REQUEST_COUNT',
        percentage: written.conditional?.percentage ?? 0,
        requestCount: written.conditional?.requestCount ?? 1,
        targets: written.conditional
          ? inProject.filter(one =>
              (written.conditional?.targets ?? [target.data.slug]).includes(one.data.slug),
            )
          : [],
        excludedClients: [...(written.conditional?.excludedClients ?? [])],
        excludedAppDeployments: [],
      },
    };
    targets.set(target, settings);
  }
  return settings;
}

/** How a federation project's services are put together. */
export type Composition = 'native' | 'legacy' | { endpoint: string };

export type ProjectSettings = { composition: Composition; nameInGitHubCheck: boolean };

const projects = new WeakMap<ProjectNode, ProjectSettings>();

export function projectSettingsOf(project: ProjectNode): ProjectSettings {
  let settings = projects.get(project);
  if (!settings) {
    settings = { composition: project.data.composition ?? 'native', nameInGitHubCheck: true };
    projects.set(project, settings);
  }
  return settings;
}

/** A key for the CLI from before access tokens, which reaches one target. */
export type RegistryTokenNode = {
  id: string;
  name: string;
  /** The secret with all but its ends hidden, as the API keeps it. */
  alias: string;
  date: string;
  lastUsedAt: string | null;
};

const hex = (key: string) =>
  [1, 2, 3, 4].map(seed => hash(key, seed).toString(16).padStart(8, '0')).join('');

const masked = (secret: string) => `${secret.slice(0, 3)}${'*'.repeat(26)}${secret.slice(-3)}`;

const registryTokens = new WeakMap<TargetNode, RegistryTokenNode[]>();

/** A target's registry tokens, newest first, as a list a mutation can change. */
export function registryTokensOf(target: TargetNode, now: Date): RegistryTokenNode[] {
  let tokens = registryTokens.get(target);
  if (!tokens) {
    tokens = (target.data.registryTokens ?? []).map(data => {
      const key = `${target.id}/${data.name}`;
      return {
        id: idOf('registry token', key),
        name: data.name,
        alias: masked(hex(key)),
        date: ago(now, data.created),
        lastUsedAt: data.lastUsed ? ago(now, data.lastUsed) : null,
      };
    });
    registryTokens.set(target, tokens);
  }
  return tokens;
}

/** Makes a registry token. Its secret is only known here, to be shown once. */
export function addRegistryToken(target: TargetNode, name: string, now: Date) {
  const tokens = registryTokensOf(target, now);
  const secret = hex(`${target.id}/made/${nextOf('settings-registry-token')}`);
  const token: RegistryTokenNode = {
    id: idOf('registry token', secret),
    name,
    alias: masked(secret),
    date: now.toISOString(),
    lastUsedAt: null,
  };
  tokens.unshift(token);
  return { token, secret };
}

const contracts = new WeakMap<TargetNode, ContractNode[]>();

/** A target's contracts, as a list a mutation can change. */
export function contractsOf(target: TargetNode, now: Date): ContractNode[] {
  let held = contracts.get(target);
  if (!held) {
    held = (target.data.contracts ?? []).map(contract => ({
      id: idOf('contract', target.id, contract.name),
      contractName: contract.name,
      createdAt: ago(now, contract.created),
      includeTags: contract.include ? [...contract.include] : null,
      excludeTags: contract.exclude ? [...contract.exclude] : null,
      removeUnreachableTypesFromPublicApiSchema: !contract.keepUnreachable,
      target,
    }));
    contracts.set(target, held);
  }
  return held;
}
