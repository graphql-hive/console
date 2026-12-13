import { useMemo, useState } from 'react';
import {
  Accordion,
  Button,
  Input,
  SegmentedControl,
  type AccordionAction,
} from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { parseVariables } from '../../../store';
import { VariablesEditor } from '../variables-editor/variables-editor';
import {
  getAt,
  operationVariables,
  setAt,
  textValue,
  valueText,
  type ValuePath,
  type VariableShape,
} from './variable-fields';
import { variablesFormStyles as styles } from './variables-form.css';

type Mode = 'form' | 'json';

const plural = (count: number, one: string, many: string) =>
  count === 1 ? `1 ${one}` : `${count} ${many}`;

type FormContext = {
  values: unknown;
  set: (path: ValuePath, value: unknown) => void;
  removeItem: (path: ValuePath, index: number) => void;
  toggled: Record<string, boolean>;
  toggle: (key: string, open: boolean) => void;
};

type NodeProps = {
  context: FormContext;
  label: string;
  /** What assistive technology calls the input: the whole way to it, such as `$order.items.1.upc`. */
  name: string;
  shape: VariableShape;
  path: ValuePath;
  defaultLabel?: string;
  /** Whether what holds this has a value, so an empty required part is a mistake and not just unused. */
  parentSet: boolean;
  onRemove?: () => void;
};

const ScalarInput = ({
  name,
  placeholder,
  value,
  reads,
  invalid,
  onValue,
}: {
  name: string;
  placeholder: string;
  value: unknown;
  reads: Extract<VariableShape, { kind: 'scalar' }>['reads'];
  invalid?: boolean;
  onValue: (value: unknown) => void;
}) => {
  // What is being typed is kept as typed until the input is left, so "1." is not rewritten to "1".
  const [draft, setDraft] = useState<string>();

  return (
    <Input
      size="sm"
      code
      aria-label={name}
      autoComplete="off"
      spellCheck={false}
      placeholder={placeholder}
      invalid={invalid}
      value={draft ?? valueText(value)}
      onChange={event => {
        setDraft(event.target.value);
        onValue(textValue(event.target.value, reads));
      }}
      onBlur={() => setDraft(undefined)}
    />
  );
};

const VariableNode = ({
  context,
  label,
  name,
  shape,
  path,
  defaultLabel,
  parentSet,
  onRemove,
}: NodeProps) => {
  const value = getAt(context.values, path);
  const isSet = value !== undefined && value !== null;
  const key = path.join('.');

  if (shape.kind === 'scalar') {
    const missing = shape.required && parentSet && !isSet;
    const placeholder = defaultLabel ? `${shape.typeLabel} = ${defaultLabel}` : shape.typeLabel;
    const input = (
      <ScalarInput
        name={name}
        placeholder={placeholder}
        value={value}
        reads={shape.reads}
        invalid={missing}
        onValue={next => context.set(path, next)}
      />
    );

    // An item of a list has no name of its own, so the input takes the row.
    if (onRemove) {
      return (
        <div className={styles.row}>
          <div className={styles.itemInput}>{input}</div>
          <Button
            iconOnly
            variant="ghost"
            size="xs"
            icon="x"
            label={`Remove ${name}`}
            onClick={onRemove}
          />
        </div>
      );
    }

    return (
      <>
        <div className={styles.row}>
          <div className={`${styles.name} ${styles.nameFill}`}>{label}</div>
          <div className={styles.input}>{input}</div>
        </div>
        {missing ? (
          <div className={styles.error} role="alert">
            <div className={styles.errorText}>Needs a value.</div>
          </div>
        ) : null}
      </>
    );
  }

  // Open when it holds something or has to; a type that holds itself stays shut until asked.
  const open = context.toggled[key] ?? (isSet || (shape.required && parentSet));
  // Read one level down whether open or not, so the rows are still there while the group closes.
  const fields = shape.kind === 'object' ? shape.fields() : [];
  const items = shape.kind === 'list' && Array.isArray(value) ? (value as unknown[]) : [];
  const record = shape.kind === 'object' && isSet ? (value as Record<string, unknown>) : {};

  let meta: string;
  if (shape.kind === 'list') meta = plural(items.length, 'item', 'items');
  else {
    const set = fields.filter(field => record[field.name] !== undefined).length;
    meta =
      set > 0 && set < fields.length
        ? `${set} of ${fields.length} set`
        : plural(fields.length, 'field', 'fields');
  }

  const actions: AccordionAction[] = [];
  if (shape.kind === 'list') {
    actions.push({
      icon: 'plus',
      label: `Add an item to ${name}`,
      onClick: () => {
        context.set([...path, items.length], shape.item().kind === 'object' ? {} : null);
        context.toggle(key, true);
      },
    });
  }
  if (onRemove) actions.push({ icon: 'x', label: `Remove ${name}`, onClick: onRemove });

  return (
    <Accordion
      density="dense"
      value={open ? [key] : []}
      onValueChange={next => context.toggle(key, next.includes(key))}
      items={[
        {
          value: key,
          title: (
            <span className={styles.groupTitle} aria-label={name}>
              <span className={styles.name}>{label}</span>
              <span className={styles.type}>{shape.typeLabel}</span>
            </span>
          ),
          meta: <span className={styles.meta}>{meta}</span>,
          actions,
          content:
            shape.kind === 'object'
              ? fields.map(field => (
                  <VariableNode
                    key={field.name}
                    context={context}
                    label={field.name}
                    name={`${name}.${field.name}`}
                    shape={field.shape}
                    defaultLabel={field.defaultLabel}
                    path={[...path, field.name]}
                    parentSet={isSet}
                  />
                ))
              : items.map((_, index) => (
                  <VariableNode
                    // Items have no identity but their place.
                    // eslint-disable-next-line react/no-array-index-key
                    key={index}
                    context={context}
                    label={`Item ${index + 1}`}
                    name={`${name}.${index + 1}`}
                    shape={shape.item()}
                    path={[...path, index]}
                    parentSet
                    onRemove={() => context.removeItem(path, index)}
                  />
                )),
        },
      ]}
    />
  );
};

/**
 * The operation's variables as a form: one input per variable the operation declares, with lists
 * and input objects opened into their parts, or the same values as JSON. Both write the variables
 * in the store, so switching loses nothing.
 */
export const VariablesForm = () => {
  const query = useAppStore.use.query();
  const operationName = useAppStore.use.operationName();
  const schema = useAppStore.use.schema();
  const variables = useAppStore.use.variables();
  const setVariables = useAppStore.use.setVariables();

  const parsed = parseVariables(variables);
  const readable =
    parsed.ok &&
    (parsed.value === undefined ||
      (typeof parsed.value === 'object' && !Array.isArray(parsed.value)));

  const [chosen, setMode] = useState<Mode>('form');
  // JSON the form cannot read can only be fixed as JSON.
  const mode = readable ? chosen : 'json';
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const instanceAttr = useInstanceAttr();

  const declared = useMemo(
    () => operationVariables({ query, operationName, schema: schema ?? undefined }),
    [query, operationName, schema],
  );

  const values: unknown = parsed.ok ? (parsed.value ?? {}) : {};
  const write = (next: unknown) => {
    const empty = typeof next === 'object' && next !== null && Object.keys(next).length === 0;
    setVariables(empty ? '' : JSON.stringify(next, null, 2));
  };

  const context: FormContext = {
    values,
    set: (path, value) => write(setAt(values, path, value)),
    removeItem: (path, index) => {
      const list = getAt(values, path);
      if (!Array.isArray(list)) return;
      write(
        setAt(
          values,
          path,
          (list as unknown[]).filter((_, at) => at !== index),
        ),
      );
    },
    toggled,
    toggle: (key, open) => setToggled(current => ({ ...current, [key]: open })),
  };

  let body;
  if (mode === 'json') body = <VariablesEditor />;
  else if (!declared.ok) body = <div className={styles.message}>{declared.message}</div>;
  else if (declared.variables.length === 0) {
    body = <div className={styles.message}>This operation takes no variables.</div>;
  } else {
    body = (
      <div className={styles.rows}>
        {declared.variables.map(variable => (
          <VariableNode
            key={variable.name}
            context={context}
            label={`$${variable.name}`}
            name={`$${variable.name}`}
            shape={variable.shape}
            defaultLabel={variable.defaultLabel}
            path={[variable.name]}
            parentSet
          />
        ))}
      </div>
    );
  }

  return (
    <div {...instanceAttr} className={styles.container}>
      <div className={styles.head}>
        <div className={styles.title}>Variables</div>
        <div className={styles.rule} />
        <SegmentedControl
          size="sm"
          aria-label="Edit variables as"
          value={mode}
          onValueChange={next => setMode(next as Mode)}
          options={[
            { value: 'form', label: 'Form', disabled: !readable },
            { value: 'json', label: 'JSON' },
          ]}
        />
      </div>
      {body}
    </div>
  );
};
