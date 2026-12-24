type Named = { data: { slug: string } };

const renamed = new WeakMap<Named, string>();

/**
 * What an organization, project or target is called now. A rename in a session is kept here and
 * not in `data`, whose slug stays the key its usage and history are worked out from.
 */
export const slugOf = (node: Named): string => renamed.get(node) ?? node.data.slug;

export const rename = (node: Named, slug: string): void => {
  renamed.set(node, slug);
};
