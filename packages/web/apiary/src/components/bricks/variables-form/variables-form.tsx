import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accordion,
  Button,
  Input,
  SegmentedControl,
  Select,
  Toggle,
  type AccordionAction,
} from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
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
  type VariableField,
  type VariableShape,
} from './variable-fields';
import type { VariablesFormLabels } from './variables-form.labels';
import { variablesFormStyles as styles } from './variables-form.css';

type Mode = 'form' | 'json';

type Toggled = Record<string, boolean>;

const isSetValue = (value: unknown) => value !== undefined && value !== null;

/** How a list or object is drawn: as a row that offers to set it, or as a group, open or shut. */
const groupState = (
  shape: Exclude<VariableShape, { kind: 'scalar' }>,
  value: unknown,
  key: string,
  parentSet: boolean,
  toggled: Toggled,
) => {
  const isSet = isSetValue(value);
  const mustHave = shape.required && parentSet;
  return {
    isSet,
    // An object nothing asks for stays one row until it is wanted, so a type that holds itself ends.
    unset: shape.kind === 'object' && !isSet && !mustHave,
    open: toggled[key] ?? (isSet || mustHave),
  };
};

/**
 * Which rows take the alternate background: every second row that shows, top to bottom. The rows
 * of a shut group are counted on their own, so they keep a stripe while the group closes.
 */
const rowStripes = (variables: readonly VariableField[], values: unknown, toggled: Toggled) => {
  const stripes = new Map<string, boolean>();
  const walk = (
    shape: VariableShape,
    path: ValuePath,
    parentSet: boolean,
    counter: { rows: number },
  ) => {
    const key = path.join('.');
    stripes.set(key, counter.rows % 2 === 1);
    counter.rows += 1;
    if (shape.kind === 'scalar') return;

    const value = getAt(values, path);
    const state = groupState(shape, value, key, parentSet, toggled);
    if (state.unset) return;
    const inner = state.open ? counter : { rows: counter.rows };
    if (shape.kind === 'object') {
      for (const field of shape.fields())
        walk(field.shape, [...path, field.name], state.isSet, inner);
    } else if (Array.isArray(value)) {
      const item = shape.item();
      value.forEach((_, index) => walk(item, [...path, index], true, inner));
    }
  };
  const counter = { rows: 0 };
  for (const variable of variables) walk(variable.shape, [variable.name], true, counter);
  return stripes;
};

/** A shut object in a line: its text values as they are, the others after their names. */
const summaryOf = (fields: readonly VariableField[], record: Record<string, unknown>) =>
  fields
    .flatMap(field => {
      const value = record[field.name];
      if (field.shape.kind !== 'scalar' || !isSetValue(value)) return [];
      return [typeof value === 'string' ? value : `${field.name} ${valueText(value)}`];
    })
    .join(', ');

type FormContext = {
  values: unknown;
  stripes: ReadonlyMap<string, boolean>;
  set: (path: ValuePath, value: unknown) => void;
  removeItem: (path: ValuePath, index: number) => void;
  toggled: Toggled;
  toggle: (key: string, open: boolean) => void;
  labels: VariablesFormLabels;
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

const NOT_SET = '';

// A value that can only be one of a few is picked, not typed. A value that is none of them, such
// as one typed in the JSON view, stays an input so it can be seen and fixed.
const ScalarSelect = ({
  name,
  placeholder,
  value,
  options,
  invalid,
  onValue,
  labels,
}: {
  name: string;
  placeholder: string;
  value: unknown;
  options: readonly unknown[];
  invalid?: boolean;
  onValue: (value: unknown) => void;
  labels: VariablesFormLabels;
}) => (
  <Select
    size="sm"
    code
    aria-label={name}
    placeholder={placeholder}
    invalid={invalid}
    value={isSetValue(value) ? valueText(value) : undefined}
    onValueChange={picked =>
      onValue(picked === NOT_SET ? undefined : options.find(option => valueText(option) === picked))
    }
    options={[
      ...options.map(option => ({ value: valueText(option), label: valueText(option) })),
      ...(isSetValue(value) ? [{ value: NOT_SET, label: labels.notSet }] : []),
    ]}
  />
);

// A Boolean is a switch. Off also draws a Boolean with no value, which the text beside it tells
// apart from false, and the x takes the value away again.
const ScalarToggle = ({
  name,
  placeholder,
  value,
  invalid,
  onValue,
  labels,
}: {
  name: string;
  placeholder: string;
  value: boolean | undefined;
  invalid?: boolean;
  onValue: (value: unknown) => void;
  labels: VariablesFormLabels;
}) => (
  <div className={styles.toggle}>
    <Toggle
      aria-label={name}
      checked={value === true}
      invalid={invalid}
      onCheckedChange={onValue}
    />
    <span className={value === undefined ? styles.toggleUnset : styles.toggleValue}>
      {value === undefined ? placeholder : String(value)}
    </span>
    {value === undefined ? null : (
      <Button
        iconOnly
        variant="ghost"
        size="xs"
        icon="x"
        label={labels.clear(name)}
        onClick={() => onValue(undefined)}
      />
    )}
  </div>
);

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
  const key = path.join('.');
  const striped = context.stripes.get(key) ?? false;
  const block = striped ? `${styles.block} ${styles.striped}` : styles.block;

  if (shape.kind === 'scalar') {
    const missing = shape.required && parentSet && !isSetValue(value);
    const placeholder = defaultLabel ? `${shape.typeLabel} = ${defaultLabel}` : shape.typeLabel;
    const picks = shape.options && (!isSetValue(value) || shape.options.includes(value));
    const input =
      picks && shape.reads === 'boolean' ? (
        <ScalarToggle
          name={name}
          placeholder={placeholder}
          value={typeof value === 'boolean' ? value : undefined}
          invalid={missing}
          onValue={next => context.set(path, next)}
          labels={context.labels}
        />
      ) : picks ? (
        <ScalarSelect
          name={name}
          placeholder={placeholder}
          value={value}
          options={shape.options ?? []}
          invalid={missing}
          onValue={next => context.set(path, next)}
          labels={context.labels}
        />
      ) : (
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
        <div className={block}>
          <div className={styles.row}>
            <div className={styles.itemInput}>{input}</div>
            <Button
              iconOnly
              variant="ghost"
              size="xs"
              icon="x"
              label={context.labels.remove(name)}
              onClick={onRemove}
            />
          </div>
        </div>
      );
    }

    return (
      <div className={block}>
        <div className={styles.row}>
          <div className={`${styles.name} ${styles.nameFill}`}>{label}</div>
          <div className={styles.value}>{input}</div>
        </div>
        {missing ? (
          <div className={styles.error} role="alert">
            <div className={styles.value}>{context.labels.needsValue}</div>
          </div>
        ) : null}
      </div>
    );
  }

  const { isSet, unset, open } = groupState(shape, value, key, parentSet, context.toggled);

  if (unset) {
    return (
      <div className={block}>
        <div className={styles.row}>
          <div className={`${styles.name} ${styles.nameFill}`}>{label}</div>
          <div className={styles.type}>{shape.typeLabel}</div>
          <div className={`${styles.value} ${styles.unset}`}>
            <span className={styles.unsetText}>{context.labels.notSet}</span>
            <Button
              variant="secondary"
              size="sm"
              aria-label={context.labels.setName(name)}
              onClick={() => {
                context.set(path, {});
                context.toggle(key, true);
              }}
            >
              {context.labels.set}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Read one level down whether open or not, so the rows are still there while the group closes.
  const fields = shape.kind === 'object' ? shape.fields() : [];
  const items = shape.kind === 'list' && Array.isArray(value) ? (value as unknown[]) : [];
  const record = shape.kind === 'object' && isSet ? (value as Record<string, unknown>) : {};

  let meta = '';
  if (shape.kind === 'list') meta = context.labels.items(items.length);
  else {
    const set = fields.filter(field => record[field.name] !== undefined).length;
    const summary = open ? '' : summaryOf(fields, record);
    if (summary) meta = summary;
    // An open item of a list says nothing here: its rows are right under it.
    else if (open && onRemove) meta = '';
    else {
      meta =
        set > 0 && set < fields.length
          ? context.labels.fieldsSet(set, fields.length)
          : context.labels.fields(fields.length);
    }
  }

  const actions: AccordionAction[] = [];
  if (shape.kind === 'list') {
    actions.push({
      icon: 'plus',
      label: context.labels.addItem(name),
      onClick: () => {
        context.set([...path, items.length], shape.item().kind === 'object' ? {} : null);
        context.toggle(key, true);
      },
    });
  }
  if (onRemove) actions.push({ icon: 'x', label: context.labels.remove(name), onClick: onRemove });

  return (
    <Accordion
      density="dense"
      value={open ? [key] : []}
      onValueChange={next => context.toggle(key, next.includes(key))}
      items={[
        {
          value: key,
          striped,
          title: (
            <span className={styles.groupTitle} aria-label={name}>
              <span className={`${styles.name} ${styles.nameFill}`}>{label}</span>
              <span className={styles.type}>{shape.typeLabel}</span>
            </span>
          ),
          meta: <span className={styles.meta[actions.length as 0 | 1 | 2]}>{meta}</span>,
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
                    label={context.labels.item(index + 1)}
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
export type VariablesFormProps = {
  /** Puts the keyboard in this variable's input. A new `nonce` asks again for the same name. */
  focus?: { name: string; nonce: number };
  /** Strings for this placement, over the provider's. */
  labels?: Partial<VariablesFormLabels>;
};

export const VariablesForm = ({ focus, labels: own }: VariablesFormProps) => {
  const labels = useLabels('variablesForm', own);
  const { query, operationName, schema, variables, setVariables } = useAppStore.pick(
    'query',
    'operationName',
    'schema',
    'variables',
    'setVariables',
  );

  const parsed = parseVariables(variables);
  const readable =
    parsed.ok &&
    (parsed.value === undefined ||
      (typeof parsed.value === 'object' && !Array.isArray(parsed.value)));

  const [chosen, setMode] = useState<Mode>('form');
  // JSON the form cannot read can only be fixed as JSON.
  const mode = readable ? chosen : 'json';
  const [toggled, setToggled] = useState<Toggled>({});
  const instanceAttr = useInstanceAttr();

  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focus) return;
    // After the popover has placed its own focus.
    const timer = setTimeout(() => {
      const field = container.current?.querySelector<HTMLElement>(
        `:is(input, button, [role="switch"])[aria-label="${focus.name}"]`,
      );
      field?.focus();
      // A Select has nothing to type in, so it opens.
      if (field instanceof HTMLButtonElement) field.click();
    });
    return () => clearTimeout(timer);
  }, [focus]);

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
    stripes: declared.ok ? rowStripes(declared.variables, values, toggled) : new Map(),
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
    labels,
  };

  let body;
  if (mode === 'json') body = <VariablesEditor />;
  else if (!declared.ok) body = <div className={styles.message}>{labels.syntaxError}</div>;
  else if (declared.variables.length === 0) {
    body = <div className={styles.message}>{labels.noVariables}</div>;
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
    <div {...instanceAttr} ref={container} className={styles.container}>
      <div className={styles.head}>
        <div className={styles.title}>{labels.title}</div>
        <div className={styles.rule} />
        <SegmentedControl
          size="sm"
          aria-label={labels.editAs}
          value={mode}
          onValueChange={next => setMode(next as Mode)}
          options={[
            { value: 'form', label: labels.form, disabled: !readable },
            { value: 'json', label: labels.json },
          ]}
        />
      </div>
      {body}
    </div>
  );
};
