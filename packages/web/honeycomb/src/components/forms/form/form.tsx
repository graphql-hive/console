import { useId, type ReactElement, type ReactNode } from 'react';
import { Banner } from '../../primitives/banner/banner';
import { Button, type ButtonAction } from '../../primitives/button/button';
import { formStyles } from './form.css';

/** A button at the end of a form. With `submit` it sends the form, as Enter in a field does. */
export type FormAction =
  | ButtonAction
  | (Omit<ButtonAction, 'onClick'> & {
      /** Sends the form. Drawn `primary` unless given another `variant`. */
      submit: true;
    });

export type FormActionsProps = {
  /** Cancel (`secondary`) first, then the one that submits. */
  actions: readonly FormAction[];
};

/** The button row that ends a form, at the end of the line. */
export function FormActions({ actions }: FormActionsProps): ReactElement {
  return (
    <div className={formStyles.actions}>
      {actions.map((action, index) =>
        'submit' in action ? (
          <Button
            key={index}
            type="submit"
            variant={action.variant ?? 'primary'}
            icon={action.icon}
            disabled={action.disabled}
          >
            {action.label}
          </Button>
        ) : (
          <Button
            key={index}
            variant={action.variant}
            icon={action.icon}
            disabled={action.disabled}
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        ),
      )}
    </div>
  );
}

export type FormProps = {
  /** Leave it out where the surface around the form already has a title. */
  title?: ReactNode;
  /** One or two sentences that say what this creates or changes. */
  description?: ReactNode;
  /** What went wrong with the request, shown over the fields. Errors in a value go on its Field. */
  error?: ReactNode;
  /** The fields, top to bottom. */
  children: ReactNode;
  /** Leave them out where the surface around the form has its own buttons. */
  actions?: readonly FormAction[];
  /** The form was sent, by its submit button or by Enter in a field. */
  onSubmit: () => void;
};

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
  onSubmit,
}: FormProps): ReactElement {
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  return (
    <form
      noValidate
      className={formStyles.form}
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
        <p id={descriptionId} className={formStyles.description}>
          {description}
        </p>
      )}
      {error ? <Banner tone="danger">{error}</Banner> : null}
      <div className={formStyles.fields}>{children}</div>
      {actions?.length ? <FormActions actions={actions} /> : null}
    </form>
  );
}
