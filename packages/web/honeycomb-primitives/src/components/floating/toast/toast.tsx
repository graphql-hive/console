import { createContext, useContext, useMemo, type ReactElement, type ReactNode } from 'react';
import { Toast as BaseToast } from '@base-ui/react/toast';
import { Button } from '../../primitives/button/button';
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
      <ToastApiProvider>{children}</ToastApiProvider>
      <BaseToast.Portal>
        <BaseToast.Viewport className={toastStyles.viewport} aria-label={labels.region}>
          <Toasts dismissLabel={labels.dismiss} />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}

type ToastItemProps = {
  toast: BaseToast.Root.ToastObject<ToastData>;
  dismissLabel: string;
  onClose: (id: string) => void;
};

function ToastItem({ toast, dismissLabel, onClose }: ToastItemProps): ReactElement {
  const { tone = 'neutral', action, dismissible = true } = toast.data ?? {};
  return (
    <BaseToast.Root toast={toast} className={toastStyles.toast}>
      <BaseToast.Content className={toastStyles.content}>
        <span className={toastStyles.dotWrap}>
          <span className={toastStyles.dot[tone]} />
        </span>
        <span className={toastStyles.text}>
          <BaseToast.Title className={toastStyles.title} />
          {toast.description ? <BaseToast.Description className={toastStyles.description} /> : null}
        </span>
        {action ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              action.onClick();
              onClose(toast.id);
            }}
          >
            {action.label}
          </Button>
        ) : null}
        {dismissible ? (
          <BaseToast.Close
            render={<Button iconOnly variant="ghost" size="sm" icon="x" label={dismissLabel} />}
          />
        ) : null}
      </BaseToast.Content>
    </BaseToast.Root>
  );
}

function Toasts({ dismissLabel }: { dismissLabel: string }): ReactElement {
  const { toasts, close } = BaseToast.useToastManager<ToastData>();

  return (
    <>
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} dismissLabel={dismissLabel} onClose={close} />
      ))}
    </>
  );
}

export type ToastApi = {
  /** Shows a toast and returns its id. */
  add: (toast: ToastOptions) => string;
  /** Closes one toast, or all of them without an id. */
  close: (id?: string) => void;
};

const ToastApiContext = createContext<ToastApi | null>(null);

// Base UI's hook also hands back the list of toasts, so whatever calls it renders again each
// time a toast comes or goes. It is called here once, and the two methods, which never change,
// go down a context of their own.
function ToastApiProvider({ children }: { children: ReactNode }): ReactElement {
  const { add, close } = BaseToast.useToastManager<ToastData>();

  const api = useMemo<ToastApi>(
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
  return <ToastApiContext.Provider value={api}>{children}</ToastApiContext.Provider>;
}

/** Shows the result of an action as a toast. Works anywhere inside a ToastProvider. */
export function useToast(): ToastApi {
  const api = useContext(ToastApiContext);
  if (!api) {
    throw new Error('useToast must be used inside a ToastProvider.');
  }
  return api;
}
