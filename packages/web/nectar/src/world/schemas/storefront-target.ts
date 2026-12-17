import type { AppDeployment, CdnToken, Collection, Target } from '../types';
import { storefrontOperations } from './storefront';

// Newest first. The versions the project's clients report are in use; the others say when they
// last were.
export const storefrontApps: readonly AppDeployment[] = [
  { name: 'back-office', version: '2.1.0', created: { hours: 5 } },
  { name: 'storefront-web', version: '4.12.0', created: { days: 4 }, activated: { days: 4 } },
  { name: 'storefront-ios', version: '3.8.1', created: { days: 6 }, activated: { days: 6 } },
  { name: 'storefront-android', version: '3.8.0', created: { days: 6 }, activated: { days: 6 } },
  { name: 'storefront-web', version: '4.11.2', created: { weeks: 2 }, activated: { weeks: 2 } },
  { name: 'back-office', version: '2.0.3', created: { weeks: 3 }, activated: { weeks: 3 } },
  { name: 'storefront-web', version: '4.10.0', created: { weeks: 4 }, activated: { weeks: 4 } },
  { name: 'storefront-ios', version: '3.7.0', created: { weeks: 5 }, activated: { weeks: 5 } },
  { name: 'partner-portal', version: '1.4.0', created: { weeks: 6 }, activated: { weeks: 6 } },
  { name: 'back-office', version: '2.0.2', created: { weeks: 7 }, activated: { weeks: 7 } },
  { name: 'storefront-android', version: '3.6.4', created: { weeks: 9 }, activated: { weeks: 9 } },
  {
    name: 'storefront-android',
    version: '3.5.0',
    created: { weeks: 15 },
    activated: { weeks: 15 },
    lastUsed: { days: 41 },
  },
  { name: 'checkout-widget', version: '0.9.0', created: { weeks: 17 }, activated: { weeks: 17 } },
  {
    name: 'storefront-ios',
    version: '3.5.0',
    created: { weeks: 23 },
    activated: { weeks: 23 },
    lastUsed: { days: 52 },
  },
  {
    name: 'storefront-web',
    version: '4.9.0',
    created: { weeks: 24 },
    activated: { weeks: 24 },
    lastUsed: { weeks: 6 },
    retired: { weeks: 5, days: 5 },
  },
  {
    name: 'back-office',
    version: '1.9.0',
    created: { weeks: 30 },
    activated: { weeks: 30 },
    lastUsed: { weeks: 11 },
    retired: { weeks: 10, days: 6 },
  },
];

export const storefrontCdnTokens: readonly CdnToken[] = [
  { alias: 'Gateway production', created: { weeks: 38 } },
  { alias: 'Edge workers', created: { weeks: 12 } },
  { alias: 'Local development', created: { days: 9 } },
];

const saved = (name: string, variables?: string) => {
  const operation = storefrontOperations.find(one => one.name === name);
  if (!operation) {
    throw new Error(`Nectar world: storefront has no operation "${name}" to save in the Lab.`);
  }
  // Without the indent it has in this source.
  const lines = operation.document.replace(/^\n+|\s+$/g, '').split('\n');
  const indent = Math.min(...lines.filter(line => line.trim()).map(line => line.search(/\S/)));
  return { name, query: `${lines.map(line => line.slice(indent)).join('\n')}\n`, variables };
};

export const storefrontCollections: readonly Collection[] = [
  {
    name: 'Storefront',
    description: 'What the product pages and search ask for',
    created: { weeks: 20 },
    updated: { days: 3 },
    operations: [
      saved('productPage', '{\n  "upc": "top-1"\n}'),
      saved('search', '{\n  "term": "lamp"\n}'),
    ],
  },
  {
    name: 'Checkout',
    created: { weeks: 14 },
    operations: [saved('orderUpdated', '{\n  "id": "order-1042"\n}')],
  },
];

export const storefrontSettings: Target['settings'] = {
  endpoint: 'https://api.example.com/graphql',
  // Staging sees every release first, so what it still uses counts too.
  conditional: { targets: ['production', 'staging'], excludedClients: ['back-office'] },
};

export const storefrontRegistryTokens: Target['registryTokens'] = [
  { name: 'CI publish', created: { weeks: 58 }, lastUsed: { hours: 1 } },
  { name: 'Gateway (old)', created: { weeks: 71 } },
];

export const storefrontPreflight: Target['preflight'] = {
  source: `const email = await lab.prompt("Email", "", { placeholder: "user@example.com" });
lab.environment.set("email", email);
console.info("Signed in as", email);
`,
  created: { weeks: 18 },
  updated: { weeks: 2 },
};
