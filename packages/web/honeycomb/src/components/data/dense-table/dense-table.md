A small read-only table of code, with rows 31px high. The Lab's response views use it for a
response's fields, its headers, a subscription's events and the preflight log.

## DenseTable or Table

- **DenseTable** when the table is short, read-only and all code: a name beside its value, or a time
  beside a message. It has no sorting, selection, row links, loading or empty state.
- **Table** for everything else, including any table a row of which can be opened.

## Cells

A cell is plain text or a JSON value.

- Plain text is a string. It wraps when it does not fit.
- A JSON value is `{ kind, value }`, with `kind` one of `string`, `number` or `keyword`. It is drawn
  in that syntax color and cut with an ellipsis. A value that is cut shows all of it in a tip on
  hover. `keyword` covers `true`, `false` and `null`. Pass the value as it reads in JSON, so a
  string keeps its quotes.
- `{ kind: 'error', value }` is plain text in the danger color, for a line of a log that failed. It
  wraps like plain text.

## Long tables

`windowed` draws only the rows on screen, inside whatever scrolls the table, so a list of thousands
costs the same as a short one. Every row is then one line high: plain text is cut where it would
have wrapped, and a cut cell shows all of its text in a tip. Use it from a few dozen rows up; a
short table does not need it.

## Usage

```tsx
<DenseTable
  label="product"
  columns={[
    { key: 'field', header: 'Field', width: 172 },
    { key: 'value', header: 'Value' }
  ]}
  rows={[
    { key: 'upc', cells: { field: 'upc', value: { kind: 'string', value: '"top-1"' } } },
    { key: 'price', cells: { field: 'price', value: { kind: 'number', value: '899' } } }
  ]}
/>
```

Give the widest column no `width`, so it takes what is left.
