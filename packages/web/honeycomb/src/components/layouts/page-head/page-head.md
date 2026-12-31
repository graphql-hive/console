The top of a page. It goes in a page layout's `head`.

## What the overline says

The page and its scope, such as "Schema · Last 7 days". Build the scope from the page's state: the
range, the graph, the subgraph. It never names the organization, project or target, because the
Context button already shows them.

## Statement or name

- `titleKind="statement"` is a sentence the app says, such as "The users subgraph, with this week's
  traffic beside its fields." It is set in the serif.
- `titleKind="name"` is a place name, such as Dashboard. It is set in the sans.

The lede is always in the serif.

## Report or hero

`hero` is for the page a place opens on, and it has a larger headline and lede. Every other page is
`report`.

## The other parts

- `back` puts a back link above the overline, on a page opened from a list. Its label is the list's
  name.
- `highlight` is the opening words of a `hero` `statement`, underlined with the highlighter: "Two
  publishes". `title` carries on from them. Keep it to a few words, so it stays on one line.
- `docsLink` puts an external link under the lede.
- `loading` stands bars in for the headline and the lede, for a headline that is made from data. The
  bars are as tall as one line of each, so a one-line headline arrives without the page moving.

The head is at most 760px wide, and the lede 680px (720px for `hero`), however wide the column is.
