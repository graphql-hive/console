Takes someone to another place. For something that happens on the page it is on, use Button.

## Kinds

| Kind       | Use                                  | Icon                   |
| ---------- | ------------------------------------ | ---------------------- |
| `internal` | Another console page. The default    | Arrow right, after     |
| `external` | Docs or another site                 | Arrow up-right, after  |
| `add`      | Starts creating something            | Plus, after            |
| `inline`   | Inside a sentence                    | None; it is underlined |
| `back`     | Returns to the list a page came from | Caret left, before     |

## With a router

Link renders an `a`. Pass the router's link through `render` and it keeps the look:

```tsx
<Link render={<RouterLink to="/checks" />}>View all checks</Link>
```
