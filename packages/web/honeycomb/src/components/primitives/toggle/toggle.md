An on/off switch that takes effect at once, with no Save. For a choice that waits for a form to be
submitted, use a Checkbox.

## Which one

- `Toggle` with a `label` is for a setting about the part of the page it sits on, such as Show
  descriptions on the heading of a fields table. It fits the `control` of a SectionHead. The label
  comes before the switch.
- `SettingRow` is a setting on its own line, with a title and a description.
- A bare `Toggle` is for a row that already names it. Give it an `aria-label`.

A toggle never filters a list: a filter is a filter chip.

`invalid` gives the switch the danger edge an Input gets, for a switch that has to be set and is
not. Say what is wrong in a line beside it.
