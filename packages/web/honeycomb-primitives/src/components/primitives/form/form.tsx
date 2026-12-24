import { useId, type ReactElement, type ReactNode } from 'react';
import { Banner } from '../banner/banner';
import { FormActions, type FormAction, type FormActionsLayout } from '../form-actions/form-actions';
import { formStyles } from './form.css';

export type FormProps = {
  /** Leave it out where the surface around the form already has a title. */
  title?: ReactNode;
  /** One or two sentences that say what this creates or changes. */
  description?: ReactNode;
  /** What went wrong with the request, shown over the fields. Errors in a value go on its Field. */
  error?: ReactNode;
  /** The fields, top to bottom. Leave them out for a form that only asks, such as a confirmation. */
  children?: ReactNode;
  /** Leave them out where the surface around the form has its own buttons. */
  actions?: readonly FormAction[];
  /** How the buttons are laid out. See `FormActions`. */
  actionsLayout?: FormActionsLayout;
  /** `sm` is for a form in a popover: smaller buttons and a denser description. */
  size?: 'md' | 'sm';
  /**
   * The form takes the height its surface gives it and keeps its buttons at the bottom. What is
   * inside scrolls itself when it is taller.
   */
  fill?: boolean;
  /** The form was sent, by its submit button or by Enter in a field. */
  onSubmit: () => void;
};

/** The button that sends a create form: it reads `busyLabel` and can't be pressed while `busy`. */
export function busySubmit(
  label: string,
  busyLabel: string,
  busy: boolean,
  ready = true,
): FormAction {
  return { submit: true, label: busy ? busyLabel : label, disabled: busy || !ready };
}

/**
 * The stack every form shares: a title, a description, the request's error, the fields and the
 * buttons. It holds no values and checks nothing; the host passes each Field its value and error.
 */
export function Form({
  title,
  description,
  error,
  children,
  actions,
  actionsLayout,
  size = 'md',
  fill = false,
  onSubmit,
}: FormProps): ReactElement {
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  return (
    <form
      noValidate
      className={fill ? formStyles.formFill : formStyles.form}
      aria-labelledby={title === undefined ? undefined : titleId}
      aria-describedby={description === undefined ? undefined : descriptionId}
      onSubmit={event => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {title === undefined ? null : (
        <h2 id={titleId} className={formStyles.title}>
          {title}
        </h2>
      )}
      {description === undefined ? null : (
        <p
          id={descriptionId}
          className={size === 'sm' ? formStyles.descriptionDense : formStyles.description}
        >
          {description}
        </p>
      )}
      {error ? <Banner tone="danger">{error}</Banner> : null}
      {children == null ? null : (
        <div className={fill ? formStyles.fieldsFill : formStyles.fields}>{children}</div>
      )}
      {actions?.length ? (
        <FormActions
          actions={actions}
          layout={actionsLayout}
          size={size === 'sm' ? 'sm' : undefined}
        />
      ) : null}
    </form>
  );
}
