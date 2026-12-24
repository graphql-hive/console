A small label on a fill. For a state with a meaning, such as Failed or Composed, use Status.

- `icon` puts a 12px icon before the label, in the label's color.
- `mono` sets the label in the mono face, for hashes and IDs.
- `onRemove` makes the tag a value in a field that takes several, such as a contract's tags: it
  gains an edge and an x that calls `onRemove`. Pass `removeLabel` to name the x, such as "Remove
  public". The tag doesn't remove itself: the caller holds the list.
