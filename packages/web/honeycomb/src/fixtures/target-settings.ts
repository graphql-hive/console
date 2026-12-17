import type { RegistryToken } from '../components/blocks/settings/registry-tokens-block';

export const registryTokens: RegistryToken[] = [
  { id: 'ci', name: 'ci', token: '8f3a••••', access: 'Read and write', lastUsed: '2 hours ago' },
  {
    id: 'local-dev',
    name: 'local dev',
    token: 'c21e••••',
    access: 'Read only',
    lastUsed: 'Not used yet',
  },
];

/** What a registry token's row says where the API has nothing to say. */
export const registryTokenWords = { noAccess: '-', notUsed: 'Not used yet' };

/** The wording of the Target settings page and its dialogs, for a target. */
export const targetSettingsFor = (target: string) => ({
  target,
  overline: 'Target',
  title: 'Settings',
  lede: `What ${target} is called, and deleting it.`,
  failed: 'Couldn’t load target settings. Nothing was changed.',
  retry: 'Try again',
  cancel: 'Cancel',
  slugSaved: 'Slug saved',
  // The API's own message: modules/target/providers/target-store.ts.
  slugTaken: 'Target slug is already taken',
  tokens: {
    title: 'Legacy registry tokens',
    description:
      'Registry tokens are the older kind and reach only this target. These still work. New tokens are access tokens, which can be limited to this target too.',
    columns: {
      name: 'Name',
      token: 'Token',
      access: 'Access',
      lastUsed: 'Last used',
      revoke: 'Revoke',
    },
    revoke: 'Revoke',
    newToken: `New access token for ${target}`,
  },
  revoke: {
    title: (name: string) => `Revoke ${name}?`,
    body: 'Anything that uses this token stops working at once. This can’t be undone.',
    submit: 'Revoke token',
    done: (name: string) => `${name} revoked`,
  },
  delete: {
    label: 'Delete target',
    description: `Deletes ${target}, with its schema versions, checks and usage data. This can’t be undone.`,
    noPermission: `Deletes ${target}, with its schema versions, checks and usage data. Deleting it needs the Delete target permission.`,
    title: `Delete ${target}?`,
    body: 'This deletes the target with every schema version, check and all usage data. Gateways reading its CDN stop getting a schema. It can’t be undone.',
    confirm: `Type ${target} to confirm`,
    submit: 'Delete target',
    done: `${target} deleted`,
  },
  notFound: {
    title: 'This target can’t be found.',
    lede: 'It may have been deleted, or the link may be for another project.',
  },
});

/** The wording of Figma's Target settings page and its dialogs. */
export const targetSettings = targetSettingsFor('production');
