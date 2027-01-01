import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accordion,
  Button,
  Row,
  SegmentedControl,
  type AccordionAction,
} from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { parseVariables } from '../../../store';
import { getAt, type ValuePath } from '../../../store/execution/variable-values';
import { VariablesEditor } from '../variables-editor/variables-editor';
import { ScalarInput, ScalarSelect, ScalarToggle } from './scalar-inputs';
import {
  isSetValue,
  operationVariables,
  valueText,
  type VariableField,
  type VariableShape,
} from './variable-fields';
import type { VariablesFormLabels } from './variables-form.labels';
import { variablesFormStyles as styles } from './variables-form.css';

type Mode = 'form' | 'json';

type Toggled = Record<string, boolean>;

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
      for (const index of value.keys()) walk(item, [...path, index], true, inner);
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

/** The open states after an item leaves a list: the items after it each move up a place. */
const withoutItem = (toggled: Toggled, list: string, index: number): Toggled => {
  const prefix = `${list}.`;
  const next: Toggled = {};
  for (const [key, open] of Object.entries(toggled)) {
    if (!key.startsWith(prefix)) {
      next[key] = open;
      continue;
    }
    const rest = key.slice(prefix.length);
    const dot = rest.indexOf('.');
    const at = Number(dot === -1 ? rest : rest.slice(0, dot));
    if (at === index) continue;
    const tail = dot === -1 ? '' : rest.slice(dot);
    next[at > index ? `${prefix}${at - 1}${tail}` : key] = open;
  }
  return next;
};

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
            <Row gap={2} align="baseline" render={<span />}>
              <span className={`${styles.name} ${styles.nameFill}`}>{label}</span>
              <span className={styles.type}>{shape.typeLabel}</span>
            </Row>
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
                    // Items have no identity but their place. Removing one moves the open states.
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
  const { query, operationName, cursor, schema, variables, setVariableAt, removeVariableItem } =
    useAppPick(
      'query',
      'operationName',
      'cursor',
      'schema',
      'variables',
      'setVariableAt',
      'removeVariableItem',
    );

  const parsed = parseVariables(variables);
  const readable =
    parsed.ok &&
    (parsed.value === undefined ||
      (typeof parsed.value === 'object' && !Array.isArray(parsed.value)));

  const [chosenMode, setChosenMode] = useState<Mode>('form');
  // JSON the form cannot read can only be fixed as JSON.
  const mode = readable ? chosenMode : 'json';
  const [toggled, setToggled] = useState<Toggled>({});
  const instanceAttr = useInstanceAttr();

  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focus) return;
    // After the popover has placed its own focus.
    const timer = setTimeout(() => {
      const field = container.current?.querySelector<HTMLElement>(
        // Inputs are named by the way to them, which starts at `$name`.
        `:is(input, button, [role="switch"])[aria-label="$${focus.name}"]`,
      );
      field?.focus();
      // A Select has nothing to type in, so it opens.
      if (field instanceof HTMLButtonElement) field.click();
    });
    return () => clearTimeout(timer);
  }, [focus]);

  const declared = useMemo(
    () => operationVariables({ query, operationName, cursor, schema: schema ?? undefined }),
    [query, operationName, cursor, schema],
  );

  const values: unknown = parsed.ok ? (parsed.value ?? {}) : {};

  const context: FormContext = {
    values,
    stripes: declared.ok ? rowStripes(declared.variables, values, toggled) : new Map(),
    set: setVariableAt,
    removeItem: (path, index) => {
      removeVariableItem(path, index);
      setToggled(current => withoutItem(current, path.join('.'), index));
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
          onValueChange={next => setChosenMode(next as Mode)}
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
