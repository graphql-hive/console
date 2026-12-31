What a page or a block shows when there is nothing to list yet: the empty hive, a title, a sentence
or two, and the way to add the first one.

## Which size

- `size="page"` goes in the page's content, under a normal Page head. The bee flies around the hive.
- `size="block"` goes inside a block. The hive is half the size and still, with no bee.

For a filter with no matches, use `BlockMessage` with `kind="empty"`. An empty state is for a list
that has never had anything in it.

## What it says

- The title names what is missing, such as "No targets yet".
- The body says what will show up here and how to add the first one, in one or two sentences.
- `action` is that way: one primary button. `docsLink` adds a quiet button beside it that opens the
  docs in a new tab.
- `setUp` holds steps or a snippet under the actions, for something that is set up outside the
  console, such as usage reporting.

## The hive

`EmptyHive` is the illustration on its own. The bee's flight is the 35 keyframes drawn in Figma, as
one CSS animation that loops every 6.6 seconds. For people who asked for less motion the bee stays
still beside the hive.

Pass `illustration={false}` for no illustration, or another illustration for a page.
