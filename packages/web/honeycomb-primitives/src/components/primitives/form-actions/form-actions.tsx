import type { ReactElement } from 'react';
import { Button, type ButtonAction } from '../button/button';
import { formActionsStyles } from './form-actions.css';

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
  /** `stacked` gives each button the form's full width, for a form that is the whole page. */
  layout?: FormActionsLayout;
  /** `sm` for a form in a popover or a pane, beside the small controls there. */
  size?: 'md' | 'sm';
};

export type FormActionsLayout = 'row' | 'stacked';

/** The buttons that end a form: a row at the end of the line, or stacked at full width. */
export function FormActions({ actions, layout = 'row', size }: FormActionsProps): ReactElement {
  return (
    <div className={formActionsStyles[layout]}>
      {actions.map((action, index) =>
        'submit' in action ? (
          <Button
            key={index}
            type="submit"
            size={size}
            variant={action.variant ?? 'primary'}
            icon={action.icon}
            disabled={action.disabled}
          >
            {action.label}
          </Button>
        ) : (
          <Button
            key={index}
            size={size}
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
