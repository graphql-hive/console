The Traces pages of a target, on `PageWide`. Traces is every trace the target's gateway sent: a
chart of how many in each four hours, the ones with errors on top, over the latest traces in a
table. Trace is one request, with the 301 aside: a `TraceTimeline` of its spans over what failed and
the operation, beside what the trace is. Selecting a span swaps the aside for that span's facts and
attributes.

## Try

- Open Filter and pick a client, a Status and a Duration. The table narrows, the chart draws what is
  left over what was filtered out, and each filter is a chip that opens its panel again.
- Paste a trace ID, such as `3f9c2a71`, under Trace ID.
- Press Load more at the foot of the table.
- On Trace, press a span, then About this trace to go back. Press a caret to close what is under a
  span.
- Set Trace's `state` to `long trace` and press a subgraph call's caret, then Expand all.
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
- On Trace, couldn't load is a danger Banner with Retry. Figma draws the attributes of one span and
  none of the spans a closed call hides: the other spans' attributes and IDs, and the spans behind
  the counts, are invented.
- The Operation block is the Insights one, a `CodeExcerpt` with no line numbers. Figma numbers the
  lines.
- More from checkout is the alert page's links block.
