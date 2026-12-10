---
'@graphql-hive/laboratory': patch
---

In the visual query plan, hovering a node highlights every node and edge on the way to it, outlines
the nodes that depend on it, and dims the rest. Edges are now quiet solid lines; only the path to
the hovered node moves. Edges that skip a column go around the nodes in it instead of through them.
The graph fits itself on load and when its pane resizes, until you pan or zoom.
