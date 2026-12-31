The result of an action, shown at the bottom right of the window, over the page, so nothing moves.

## When to use it

The result of an action is always a toast, success or failure. A Banner is only for a standing state
of the page that lasts until it is resolved.

- `success` and `neutral` close themselves.
- `danger` stays until it is dismissed, and always has its dismiss button.

## Setting it up

Put one `ToastProvider` around the app, with its wording. Anything inside calls `useToast`.

```tsx
<ToastProvider labels={{ region: 'Notifications', dismiss: 'Dismiss' }}>
  <App />
</ToastProvider>
```

```tsx
const toasts = useToast()

toasts.add({
  tone: 'success',
  title: 'Target deleted',
  description: 'staging and its history are gone.',
  action: { label: 'Undo', onClick: restore }
})
```

`add` returns the toast's id; `close(id)` closes it early.

## Behavior

- Toasts stack upward, newest at the bottom.
- Hovering or focusing the stack pauses the timers.
- <kbd>F6</kbd> moves focus to the toasts. A toast can be swiped away.
- Choosing a toast's action closes it.
