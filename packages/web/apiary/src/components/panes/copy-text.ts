import { useNotify } from '../../state/notify-context';

/**
 * Copies text and says so in a toast. navigator.clipboard is undefined on plain http and in a
 * sandboxed iframe, and the DOM lib declares it as always present, hence the narrower local view.
 */
export const useCopy = () => {
  const notify = useNotify();

  return (text: string, copied: string) => {
    const { clipboard } = navigator as { clipboard?: Clipboard };
    const failed = () => notify({ tone: 'danger', title: 'Could not copy to the clipboard.' });

    if (!clipboard) {
      failed();
      return;
    }
    void Promise.resolve(clipboard.writeText(text)).then(
      () => notify({ tone: 'success', title: copied }),
      failed,
    );
  };
};
