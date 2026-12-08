import { useMemo, type ReactElement, type ReactNode } from 'react';
import { Toast as BaseToast } from '@base-ui/react/toast';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { toastStyles } from './toast.css';

export type ToastTone = 'success' | 'danger' | 'neutral';

export type ToastOptions = {
  /** `success` and `neutral` close themselves. `danger` stays until it is dismissed. */
  tone?: ToastTone;
  /** What happened, in a few words. */
  title: ReactNode;
  /** A sentence more, when the title isn't enough. */
  description?: ReactNode;
  /** One small button, such as Undo. Choosing it closes the toast. */
  action?: { label: ReactNode; onClick: () => void };
  /** Whether the toast has a dismiss button. On by default, and always on for `danger`. */
  dismissible?: boolean;
  /** How long the toast stays, in ms. `0` keeps it until it is dismissed. */
  timeout?: number;
};

type ToastData = Pick<ToastOptions, 'action'> & { tone: ToastTone; dismissible: boolean };

export type ToastLabels = {
  /** Names the list of toasts for assistive technology, such as "Notifications". */
  region: string;
  /** Names the dismiss button of a toast. */
  dismiss: string;
};

export type ToastProviderProps = {
  labels: ToastLabels;
  /** How long a toast stays when it doesn't say, in ms. */
  timeout?: number;
  /** How many toasts show at once. */
  limit?: number;
  /** The app. Anything inside can call `useToast`. */
  children: ReactNode;
};

/**
 * Holds the toasts and draws them at the bottom right of the window, over the page. Put one
 * around the app.
 */
export function ToastProvider({
  labels,
  timeout,
  limit,
  children,
}: ToastProviderProps): ReactElement {
  return (
    <BaseToast.Provider timeout={timeout} limit={limit}>
      {children}
      <BaseToast.Portal>
        <BaseToast.Viewport className={toastStyles.viewport} aria-label={labels.region}>
          <Toasts dismissLabel={labels.dismiss} />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}

function Toasts({ dismissLabel }: { dismissLabel: string }): ReactElement {
  const { toasts, close } = BaseToast.useToastManager<ToastData>();

  return (
    <>
      {toasts.map(toast => {
        const { tone = 'neutral', action, dismissible = true } = toast.data ?? {};
        return (
          <BaseToast.Root key={toast.id} toast={toast} className={toastStyles.toast}>
            <BaseToast.Content className={toastStyles.content}>
              <span className={toastStyles.dotWrap}>
                <span className={toastStyles.dot[tone]} />
              </span>
              <span className={toastStyles.text}>
                <BaseToast.Title className={toastStyles.title} />
                {toast.description ? (
                  <BaseToast.Description className={toastStyles.description} />
                ) : null}
              </span>
              {action ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    action.onClick();
                    close(toast.id);
                  }}
                >
                  {action.label}
                </Button>
              ) : null}
              {dismissible ? (
                <BaseToast.Close
                  render={
                    <Button iconOnly variant="ghost" size="sm" icon="x" label={dismissLabel} />
                  }
                />
              ) : null}
            </BaseToast.Content>
          </BaseToast.Root>
        );
      })}
    </>
  );
}

export type ToastApi = {
  /** Shows a toast and returns its id. */
  add: (toast: ToastOptions) => string;
  /** Closes one toast, or all of them without an id. */
  close: (id?: string) => void;
};

/** Shows the result of an action as a toast. Works anywhere inside a ToastProvider. */
export function useToast(): ToastApi {
  const { add, close } = BaseToast.useToastManager<ToastData>();

  return useMemo(
    () => ({
      add: ({ tone = 'neutral', title, description, action, dismissible = true, timeout }) =>
        add({
          title,
          description,
          type: tone,
          timeout: timeout ?? (tone === 'danger' ? 0 : undefined),
          priority: tone === 'danger' ? 'high' : 'low',
          data: { tone, action, dismissible: dismissible || tone === 'danger' },
        }),
      close,
    }),
    [add, close],
  );
}
