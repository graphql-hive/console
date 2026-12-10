The Traces pages of a target, on `PageWide`. Traces is every trace the target's gateway sent: a
chart of how many in each four hours, the ones with errors on top, over the latest traces in a
table.

## Try

- Open Filter and pick a client, a Status and a Duration. The table narrows, the chart draws what is
  left over what was filtered out, and each filter is a chip that opens its panel again.
- Paste a trace ID, such as `3f9c2a71`, under Trace ID.
- Press Load more at the foot of the table.
- Set `state` to `nothing matches`, `no traces yet`, `tracing off`, `loading` and `couldn’t load`.

## Stand-ins

- Only Duration and Trace ID have a panel in Figma. The other eleven filters use the panel that
  fits: ticks for a list, a field for the three HTTP texts.
- Couldn't load isn't drawn: each block shows its own error with Retry.
- Figma draws fifteen traces and the first subgraph of each. The other subgraphs and every older
  trace are invented, and the range changes nothing.
- Filtered-out bars are drawn in the `other` series color. Figma draws them in the track color,
  which the charts don't have.
- The gateway config is a `CodeBlock` under its file name. Figma draws it as a block named Hive
  Gateway config.
