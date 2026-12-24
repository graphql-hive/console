type Page = { first?: number | null; after?: string | null };

/**
 * A page of nodes in the shape the API's connections have. The cursor is the node's id, so a page
 * stays in place when something is added in front of it.
 */
export function connection<Node extends { id: string }>(nodes: readonly Node[], page: Page = {}) {
  const start = page.after ? nodes.findIndex(node => node.id === page.after) + 1 : 0;
  const end = page.first == null ? nodes.length : start + Math.max(0, page.first);
  const shown = nodes.slice(start, end);
  return {
    total: nodes.length,
    edges: shown.map(node => ({ cursor: node.id, node })),
    pageInfo: {
      hasNextPage: end < nodes.length,
      hasPreviousPage: start > 0,
      startCursor: shown[0]?.id ?? '',
      endCursor: shown.at(-1)?.id ?? '',
    },
  };
}
