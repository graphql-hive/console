import { useLabels } from '../../labels/use-labels';
import { useNotify } from '../../state/notify-context';

/**
 * Copies text and says so in a toast. navigator.clipboard is undefined on plain http and in a
 * sandboxed iframe, and the DOM lib declares it as always present, hence the narrower local view.
 */
export const useCopy = (copyFailed?: string) => {
  const notify = useNotify();
  const labels = useLabels('responsePane');
  const failedTitle = copyFailed ?? labels.copyFailed;

  return (text: string, copied: string) => {
    const { clipboard } = navigator as { clipboard?: Clipboard };
    const failed = () => notify({ tone: 'danger', title: failedTitle });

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
