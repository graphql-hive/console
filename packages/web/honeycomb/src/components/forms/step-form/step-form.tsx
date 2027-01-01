import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import { Form } from '@graphql-hive/honeycomb-primitives';
import { firstControl } from '@graphql-hive/honeycomb-primitives/hooks/first-control';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
import { Steps } from '../steps/steps';
import { stepFormStyles as styles } from './step-form.css';

export type StepFormLabels = {
  /** Names the steps for assistive technology: "Progress". */
  progress: string;
  cancel: string;
  back: string;
  next: string;
  /** The last step's button: "Create role", "Save". */
  submit: string;
};

export type StepFormProps = {
  /** The steps' names, in order. */
  steps: readonly string[];
  /** The step shown, counted from 0. */
  current: number;
  /** What went wrong when saving. */
  error?: ReactNode;
  /** The form is being saved: the buttons wait. */
  busy?: boolean;
  /** The shown step can't be left yet: Next, or the last step's button, waits. */
  nextDisabled?: boolean;
  labels: StepFormLabels;
  onCancel: () => void;
  onBack: () => void;
  /** Next was pressed, or Enter in a field, on any step but the last. */
  onNext: () => void;
  onSubmit: () => void;
  /** The shown step's fields. */
  children: ReactNode;
};

/**
 * A form in steps, for a sheet: the steps, the shown step's fields and Back and Next. It fills
 * the sheet, so the buttons stay at the bottom from step to step and a long step scrolls between
 * them. Used by RoleForm and TokenForm; not exported from the package.
 */
export function StepForm({
  steps,
  current,
  error,
  busy = false,
  nextDisabled = false,
  labels,
  onCancel,
  onBack,
  onNext,
  onSubmit,
  children,
}: StepFormProps): ReactElement {
  const content = useRef<HTMLDivElement>(null);
  const shown = useRef(current);
  const last = current === steps.length - 1;

  // A new step starts at its first control, or on the answers when there is nothing to fill in.
  useEffect(() => {
    if (shown.current === current) {
      return;
    }
    shown.current = current;
    const control = firstControl(content.current, [
      'input',
      'textarea',
      'button',
      '[role="switch"]',
    ]);
    (control ?? content.current)?.focus();
  }, [current]);

  return (
    <Form
      fill
      error={error}
      onSubmit={last ? onSubmit : onNext}
      actions={[
        current === 0
          ? { label: labels.cancel, variant: 'secondary', onClick: onCancel }
          : { label: labels.back, variant: 'secondary', onClick: onBack, disabled: busy },
        { label: last ? labels.submit : labels.next, submit: true, disabled: busy || nextDisabled },
      ]}
    >
      <Steps label={labels.progress} steps={steps.map(label => ({ label }))} current={current} />
      <Scroller grow focusable={false} ringRoom>
        <div ref={content} tabIndex={-1} className={styles.step}>
          {children}
        </div>
      </Scroller>
    </Form>
  );
}
