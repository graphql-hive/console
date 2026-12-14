import { useEffect, useState, type FormEvent } from 'react';
import { Button, Dialog, Input } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppStore } from '../../../state';
import { scope } from '../../../theme/scope';
import type { PreflightPromptLabels } from './preflight-prompt.labels';
import { preflightPromptStyles as styles } from './preflight-prompt.css';

export type PreflightPromptProps = {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<PreflightPromptLabels>;
};

/**
 * The question a preflight script asks with `lab.prompt`, as a dialog over the page: the script
 * starts it, not a control, and the run waits for the answer. Cancel stops the run.
 */
export const PreflightPrompt = ({ labels: own }: PreflightPromptProps = {}) => {
  const labels = useLabels('preflightPrompt', own);
  const { preflightPrompt: prompt, answerPreflightPrompt: answer } = useAppStore.pick(
    'preflightPrompt',
    'answerPreflightPrompt',
  );
  const [value, setValue] = useState('');
  // Held so the dialog keeps its words while it closes.
  const [shown, setShown] = useState(prompt);

  useEffect(() => {
    if (!prompt) return;
    setShown(prompt);
    setValue(prompt.defaultValue ?? '');
  }, [prompt]);

  const title = shown?.title.trim() || labels.untitled;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    answer(value);
  };

  return (
    <Dialog
      alert
      open={prompt !== undefined}
      onOpenChange={open => {
        if (!open) answer(null);
      }}
      title={labels.title(title)}
      content={
        <div {...scope}>
          <form className={styles.form} onSubmit={submit}>
            <label className={styles.field}>
              <span className={styles.label}>{title}</span>
              <Input
                // eslint-disable-next-line jsx-a11y/no-autofocus
                autoFocus
                value={value}
                placeholder={shown?.placeholder}
                onChange={event => setValue(event.currentTarget.value)}
              />
            </label>
            <div className={styles.actions}>
              <Button variant="secondary" type="button" onClick={() => answer(null)}>
                {labels.cancel}
              </Button>
              <Button variant="primary" type="submit">
                {labels.continue}
              </Button>
            </div>
          </form>
        </div>
      }
    >
      {shown?.description ?? labels.description}
    </Dialog>
  );
};
