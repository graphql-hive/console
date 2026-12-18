---
'@graphql-hive/laboratory': minor
---

The query plan tab renders Hive Router's plan format, a flat list of fetches (`kind: "FetchPlan"`
in `extensions.queryPlan`).

- Text shows one card per fetch, grouped in waves of fetches that run in parallel, under a summary
  of fetches, waves, subgraphs and deferred parts. A card shows its subgraph and kind, the fetches
  it needs and the ones that need it (click to jump, hover to highlight), where its data goes, then
  the GraphQL it sends (the operation, or the input and output of each entity call), foldable and
  copyable. Deferred parts follow, with the fetches that serve them and what they deliver.
- Visual draws each fetch as a compact node, linked to the fetches it needs. Deferred fetches get a
  dashed border and their `defer(label: ...)`. Clicking a node opens its card from the Text view in
  a side panel next to the graph (Esc closes it).

Plans in the `QueryPlan` tree format render as before.
