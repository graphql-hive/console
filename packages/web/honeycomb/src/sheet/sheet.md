A sheet along the end edge of the window, over the page. It is for the details of a row and for a
form too long for a `Dialog`. It takes the place of the `SidePanel`.

- 540px wide and 16px from the window's top, end and bottom edges. On a narrow window it takes the
  width there is.
- The page behind is tinted with `bg/underlay` and a 4px blur, lighter than a dialog's scrim, so it
  stays readable.
- `title` and `description` are the voice heading and body. The content goes under them as
  `children`, and `actions` puts buttons at the end under the content, Cancel first.
- <kbd>esc</kbd>, the close button and a click outside close it. The focus goes to the close button
  when it opens, or to the first field of a form, and back to what opened it when it closes.
- Content taller than the window scrolls inside the sheet.

## Wording

The component holds no wording of its own. `labels` names the close button and gives the key shown
beside it.
