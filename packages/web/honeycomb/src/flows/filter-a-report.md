Filtering the Insights page of a target, doable from start to finish without the pointer. Nothing
here is a new component: the `FilterRow` in the Controls row opens a `FilterMenu`, a
`DateRangeMenu`, a `SaveFilterPanel` and the `SavedFilterList`s. The page is the Insights screen on
nectar, so the numbers and charts follow the filters and the range, and a saved filter is kept.

## Filter, set a range, save and reopen

<kbd>Tab</kbd> to the Filter button.

- Press <kbd>↵</kbd>, <kbd>↓</kbd> to Client and <kbd>→</kbd>. Type `store`, <kbd>↓</kbd> to a
  client and press <kbd>↵</kbd> to check it. <kbd>esc</kbd> closes the panel, <kbd>esc</kbd> again
  closes the menu. The row has a Client chip, the Filter button counts 1, and Save filter appears.
- <kbd>Tab</kbd> to Last 7 days and press <kbd>↵</kbd>. Type `now-14d` over From and press
  <kbd>↵</kbd>: the chip says Last 14 days. Or <kbd>Tab</kbd> on to the ranges and pick one with
  <kbd>↓</kbd> and <kbd>↵</kbd>.
- <kbd>Tab</kbd> to Save filter and press <kbd>↵</kbd>. Type a name and press <kbd>↵</kbd>. A name
  that is taken, such as `Checkout operations`, says so and can't be saved. The Filter button turns
  into the name, the focus is on it, and a toast confirms. Hide the foundry's Controls panel to see
  the toast.
- <kbd>Tab</kbd> to the ✕ beside the name and press <kbd>↵</kbd>: the filters are cleared and the
  focus is back on Filter.
- Press <kbd>↵</kbd>, <kbd>↓</kbd> to My saved filters, <kbd>→</kbd>, then <kbd>↓</kbd> to the one
  you saved and <kbd>↵</kbd>. Its client and range are back.
- <kbd>Tab</kbd> to the ✕ of the Client chip and press <kbd>↵</kbd>. The saved filter no longer
  matches the page, so Update appears. Press <kbd>↵</kbd> on it, <kbd>Tab</kbd> to Update and press
  <kbd>↵</kbd>.
