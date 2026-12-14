import { useEffect, useState, type FormEvent } from 'react';
import { Button, Dialog, Input } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { scope } from '../../../theme/scope';
import { preflightPromptStyles as styles } from './preflight-prompt.css';

/**
 * The question a preflight script asks with `lab.prompt`, as a dialog over the page: the script
 * starts it, not a control, and the run waits for the answer. Cancel stops the run.
 */
export const PreflightPrompt = () => {
  const prompt = useAppStore.use.preflightPrompt();
  const answer = useAppStore.use.answerPreflightPrompt();
  const [value, setValue] = useState('');
  // Held so the dialog keeps its words while it closes.
  const [shown, setShown] = useState(prompt);

  useEffect(() => {
    if (!prompt) return;
    setShown(prompt);
    setValue(prompt.defaultValue ?? '');
  }, [prompt]);

  const title = shown?.title.trim() || 'a value';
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
      title={`The preflight script asks for ${title}`}
      content={
        <div {...scope}>
          <form className={styles.form} onSubmit={submit}>
            <label className={styles.field}>
              <span className={styles.label}>{title}</span>
              <Input
                autoFocus
                value={value}
                placeholder={shown?.placeholder}
                onChange={event => setValue(event.currentTarget.value)}
              />
            </label>
            <div className={styles.actions}>
              <Button variant="secondary" type="button" onClick={() => answer(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Continue
              </Button>
            </div>
          </form>
        </div>
      }
    >
      {shown?.description ?? 'It needs a value before the operation runs.'}
    </Dialog>
  );
};
