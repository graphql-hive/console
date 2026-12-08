import { useId, type ReactElement, type ReactNode } from 'react';
import { Field } from '../../forms/field/field';
import { Button } from '../../primitives/button/button';
import { Input } from '../../primitives/input/input';
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '../../primitives/segmented-control/segmented-control';
import { saveFilterPanelStyles } from './save-filter-panel.css';

type Shared = {
  /** "Save this filter", or a question that names the saved filter being updated. */
  title: ReactNode;
  labels: {
    /** The button that closes the panel: "Cancel". */
    cancel: string;
    /** The button that saves: "Save filter" or "Update". */
    submit: string;
  };
  /** Stops a second save, while the first is on its way or the name is missing. */
  disabled?: boolean;
  onCancel: () => void;
  /** Called by the save button and by Enter in the name field. */
  onSubmit: () => void;
};

/** Who can see the saved filter. Leave it out for a person who can't share one. */
export type SaveFilterVisibility = {
  /** "Who can see it". */
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  /** Two or three choices, such as Only me and Shared. */
  options: readonly SegmentedControlOption[];
};

export type SaveFilterPanelSaveProps = Shared & {
  kind: 'save';
  /** The name field. */
  name: {
    /** "Name". */
    label: string;
    placeholder?: string;
    value: string;
    onValueChange: (value: string) => void;
    /** What is wrong with the name, such as one that is taken. */
    error?: ReactNode;
  };
  visibility?: SaveFilterVisibility;
};

export type SaveFilterPanelUpdateProps = Shared & {
  kind: 'update';
  /** What updating does: "It will use the filters and date range on this page." */
  description: ReactNode;
};

export type SaveFilterPanelProps = SaveFilterPanelSaveProps | SaveFilterPanelUpdateProps;

/**
 * Names and saves the filters on the page, or updates a saved filter that was changed. It goes in
 * the `panel` of a FilterRow's `action`.
 */
export function SaveFilterPanel(props: SaveFilterPanelProps): ReactElement {
  const { title, labels, disabled, onCancel, onSubmit } = props;
  const titleId = useId();

  return (
    <form
      className={saveFilterPanelStyles.panel}
      aria-labelledby={titleId}
      onSubmit={event => {
        event.preventDefault();
        if (!disabled) {
          onSubmit();
        }
      }}
    >
      <div className={saveFilterPanelStyles.body[props.kind]}>
        <h2 id={titleId} className={saveFilterPanelStyles.title}>
          {title}
        </h2>
        {props.kind === 'save' ? (
          <>
            <Field label={props.name.label} error={props.name.error}>
              <Input
                placeholder={props.name.placeholder}
                value={props.name.value}
                onValueChange={props.name.onValueChange}
              />
            </Field>
            {props.visibility ? (
              <div className={saveFilterPanelStyles.visibility}>
                <span className={saveFilterPanelStyles.label}>{props.visibility.label}</span>
                <SegmentedControl
                  size="sm"
                  aria-label={props.visibility.label}
                  value={props.visibility.value}
                  onValueChange={props.visibility.onValueChange}
                  options={props.visibility.options}
                />
              </div>
            ) : null}
          </>
        ) : (
          <p className={saveFilterPanelStyles.description}>{props.description}</p>
        )}
      </div>
      <div className={saveFilterPanelStyles.actions}>
        <Button variant="secondary" onClick={onCancel}>
          {labels.cancel}
        </Button>
        <Button type="submit" variant="primary" disabled={disabled}>
          {labels.submit}
        </Button>
      </div>
    </form>
  );
}
