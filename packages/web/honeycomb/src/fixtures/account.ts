/** The signed-in person and what they belong to, for flow and screen previews. */
export const user = { name: 'Sam Rivera', email: 'sam@example.com' };

export const organizations = ['acme', 'acme-labs', 'northwind'];

export const links = {
  meeting: 'https://example.com/meeting',
  documentation: 'https://example.com/docs',
  status: 'https://example.com/status',
};

/** What the Context button says in each scope. */
export const contexts = {
  organization: { icon: 'buildings', project: 'acme' },
  project: { project: 'storefront-api' },
  target: { project: 'storefront-api', target: 'production', graph: 'default' },
} as const;
