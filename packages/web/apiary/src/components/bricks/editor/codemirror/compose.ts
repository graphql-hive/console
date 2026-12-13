import type { GraphQLSchema } from 'graphql';
import { Facet, StateField, type EditorState, type Extension } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  GutterMarker,
  lineNumbers,
  lineNumberWidgetMarker,
  WidgetType,
  type DecorationSet,
} from '@codemirror/view';
import { checkboxStyles } from '@graphql-hive/honeycomb-primitives/components/primitives/checkbox/checkbox.css';
import { typography, vars } from '../../../../theme';
import {
  composeMarks,
  type ComposeTarget,
  type RootOperation,
  type UnusedField,
} from './compose-marks';

/** How often each field is requested, for the unused rows of the Compose view. */
export type FieldUsage = {
  /** Requests by schema coordinate, such as `Product.brand`. A field left out shows nothing. */
  counts: Readonly<Record<string, number>>;
  /** The time the counts cover, as it reads after "no requests in": `30d`. */
  period: string;
};

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

export const usageLabel = (usage: FieldUsage | undefined, coordinate: string) => {
  const count = usage?.counts[coordinate];
  if (usage === undefined || count === undefined) return undefined;
  if (count === 0) return `no requests in ${usage.period}`;
  return `${compact.format(count).toLowerCase()} ${count === 1 ? 'request' : 'requests'}`;
};

export type ComposeConfig = {
  schema: GraphQLSchema;
  /** Whether the fields a selection leaves out are listed under it. */
  unusedFields: boolean;
  /** The root type an empty document offers fields from. */
  emptyRoot: RootOperation;
  fieldUsage?: FieldUsage;
  /** Called with the field to add or take out. The caret is already in its operation. */
  onToggle: (target: ComposeTarget) => void;
};

const composeConfig = Facet.define<ComposeConfig, ComposeConfig | undefined>({
  combine: values => values[0],
});

const SVG = 'http://www.w3.org/2000/svg';

// The honeycomb Checkbox, drawn by hand: a widget is plain DOM, not React.
const checkbox = (checked: boolean) => {
  const box = document.createElement('span');
  box.className = `${checkboxStyles.checkbox} cm-apiary-compose-check`;
  const tick = box.appendChild(document.createElementNS(SVG, 'svg'));
  tick.setAttribute('class', checkboxStyles.tick);
  tick.setAttribute('viewBox', '0 0 16 16');
  const path = tick.appendChild(document.createElementNS(SVG, 'path'));
  path.setAttribute('class', checkboxStyles.tickPath);
  path.setAttribute('d', 'M4 8L7 11L12 5');
  path.setAttribute('pathLength', '1');
  if (checked) {
    box.setAttribute('data-checked', '');
    tick.setAttribute('data-checked', '');
  }
  return box;
};

// Puts the caret in the field's operation first: the store toggles in the operation the caret is in.
const toggle = (view: EditorView, at: number, target: ComposeTarget) => {
  view.dispatch({ selection: { anchor: Math.min(at, view.state.doc.length) } });
  view.state.facet(composeConfig)?.onToggle(target);
};

const sameTarget = (a: ComposeTarget, b: ComposeTarget) =>
  a.rootOperation === b.rootOperation &&
  a.argument === b.argument &&
  a.path.join('.') === b.path.join('.');

class PickedWidget extends WidgetType {
  readonly pos: number;
  readonly name: string;
  readonly target: ComposeTarget;

  constructor(pos: number, name: string, target: ComposeTarget) {
    super();
    this.pos = pos;
    this.name = name;
    this.target = target;
  }

  override eq(other: PickedWidget) {
    return other.pos === this.pos && sameTarget(other.target, this.target);
  }

  override toDOM(view: EditorView) {
    const box = checkbox(true);
    box.setAttribute('role', 'checkbox');
    box.setAttribute('aria-checked', 'true');
    box.setAttribute('aria-label', this.name);
    box.addEventListener('mousedown', event => {
      event.preventDefault();
      toggle(view, this.pos, this.target);
    });
    return box;
  }

  override ignoreEvent() {
    return true;
  }
}

class TypeWidget extends WidgetType {
  readonly label: string;

  constructor(label: string) {
    super();
    this.label = label;
  }

  override eq(other: TypeWidget) {
    return other.label === this.label;
  }

  override toDOM() {
    const label = document.createElement('span');
    label.className = 'cm-apiary-compose-type';
    label.textContent = this.label;
    return label;
  }
}

class UnusedWidget extends WidgetType {
  readonly at: number;
  readonly indent: number;
  readonly rows: readonly UnusedField[];
  readonly usage: readonly (string | undefined)[];

  constructor(at: number, indent: number, rows: readonly UnusedField[], usage?: FieldUsage) {
    super();
    this.at = at;
    this.indent = indent;
    this.rows = rows;
    this.usage = rows.map(row =>
      row.kind === 'argument' ? 'argument' : usageLabel(usage, row.coordinate),
    );
  }

  override eq(other: UnusedWidget) {
    return (
      other.at === this.at &&
      other.indent === this.indent &&
      other.rows.length === this.rows.length &&
      other.rows.every((row, index) => {
        const mine = this.rows[index];
        return (
          mine !== undefined &&
          sameTarget(row.target, mine.target) &&
          other.usage[index] === this.usage[index]
        );
      })
    );
  }

  override toDOM(view: EditorView) {
    const list = document.createElement('div');
    list.className = 'cm-apiary-compose-unused-list';
    list.style.setProperty('--apiary-compose-indent', `${this.indent}ch`);
    for (const [index, field] of this.rows.entries()) {
      const row = list.appendChild(document.createElement('div'));
      row.className = 'cm-apiary-compose-unused';
      row.setAttribute('role', 'checkbox');
      row.setAttribute('aria-checked', 'false');
      row.setAttribute(
        'aria-label',
        field.kind === 'argument' ? `${field.name} argument` : field.name,
      );
      row.append(checkbox(false));
      const name = row.appendChild(document.createElement('span'));
      name.textContent =
        field.kind === 'argument' ? `${field.name}:` : `${field.name}${field.signature}`;
      const type = row.appendChild(document.createElement('span'));
      type.className = 'cm-apiary-compose-unused-type';
      type.textContent = field.typeLabel;
      const usage = this.usage[index];
      if (usage !== undefined) {
        const requests = row.appendChild(document.createElement('span'));
        requests.className = 'cm-apiary-compose-usage';
        requests.textContent = usage;
      }
      row.addEventListener('mousedown', event => {
        event.preventDefault();
        toggle(view, this.at, field.target);
      });
    }
    return list;
  }

  override ignoreEvent() {
    return true;
  }
}

const build = (state: EditorState): DecorationSet | undefined => {
  const config = state.facet(composeConfig);
  if (!config) return Decoration.none;

  const marks = composeMarks({
    query: state.doc.toString(),
    schema: config.schema,
    unusedFields: config.unusedFields,
    emptyRoot: config.emptyRoot,
  });
  if (!marks) return undefined;

  return Decoration.set(
    [
      ...marks.picked.map(mark =>
        Decoration.widget({
          widget: new PickedWidget(mark.pos, mark.name, mark.target),
          side: -1,
        }).range(mark.pos),
      ),
      ...marks.types.map(mark =>
        Decoration.widget({ widget: new TypeWidget(mark.label), side: 1 }).range(mark.pos),
      ),
      // Before the unused fields that share its line: the arguments belong to the field above.
      ...marks.arguments.map(mark =>
        Decoration.widget({
          widget: new UnusedWidget(mark.at, mark.indent, mark.rows, config.fieldUsage),
          block: true,
          side: -2,
        }).range(mark.pos),
      ),
      ...marks.unused.map(mark =>
        Decoration.widget({
          widget: new UnusedWidget(mark.at, mark.indent, mark.rows, config.fieldUsage),
          block: true,
          side: -1,
        }).range(mark.pos),
      ),
    ],
    true,
  );
};

// A state field, not a view plugin: the rows of unused fields are block widgets.
const composeField = StateField.define<DecorationSet>({
  create: state => build(state) ?? Decoration.none,
  update: (value, tr) => {
    const configured = tr.startState.facet(composeConfig) !== tr.state.facet(composeConfig);
    if (!tr.docChanged && !configured) return value;
    // While the text does not parse the marks stay where they were, so the lines do not jump.
    return build(tr.state) ?? value.map(tr.changes);
  },
  provide: field => EditorView.decorations.from(field),
});

// How many rows of unused fields are drawn above the line that starts at `lineFrom`, and above
// every line before it. Each row takes a line number, so the numbers count what is on screen.
const unusedRowsThrough = (state: EditorState, lineFrom: number) => {
  let rows = 0;
  state.field(composeField).between(0, lineFrom, (from, _to, decoration) => {
    const widget: unknown = decoration.spec.widget;
    if (widget instanceof UnusedWidget && from <= lineFrom) rows += widget.rows.length;
  });
  return rows;
};

class UnusedNumbers extends GutterMarker {
  readonly first: number;
  readonly count: number;

  constructor(first: number, count: number) {
    super();
    this.first = first;
    this.count = count;
  }

  override eq(other: UnusedNumbers) {
    return other.first === this.first && other.count === this.count;
  }

  override toDOM() {
    const numbers = document.createElement('div');
    numbers.className = 'cm-apiary-compose-numbers';
    for (let index = 0; index < this.count; index += 1) {
      numbers.appendChild(document.createElement('div')).textContent = String(this.first + index);
    }
    return numbers;
  }
}

const composeNumbers: Extension = [
  lineNumbers({
    formatNumber: (lineNo, state) => {
      if (state.field(composeField, false) === undefined) return String(lineNo);
      const line = state.doc.line(Math.min(lineNo, state.doc.lines));
      return String(lineNo + unusedRowsThrough(state, line.from));
    },
  }),
  lineNumberWidgetMarker.of((view, widget, block) => {
    if (!(widget instanceof UnusedWidget)) return null;
    const line = view.state.doc.lineAt(block.from);
    // Two lists can share a line: a field's arguments, then the fields its parent leaves out.
    let above = 0;
    let found = false;
    view.state.field(composeField).between(0, line.from, (_from, _to, decoration) => {
      const other: unknown = decoration.spec.widget;
      if (other === widget) found = true;
      if (!found && other instanceof UnusedWidget) above += other.rows.length;
    });
    return new UnusedNumbers(line.number + above, widget.rows.length);
  }),
];

const composeTheme = EditorView.baseTheme({
  '.cm-apiary-compose-numbers > div': { lineHeight: '1.625rem' },
  // Figma's editor row, with room for a 16px box.
  '.cm-line, .cm-gutterElement': { lineHeight: '1.625rem' },
  '.cm-apiary-compose-check': {
    marginInlineEnd: vars.space[2],
    verticalAlign: 'middle',
    // The box sits on the text's middle, not its baseline.
    position: 'relative',
    insetBlockStart: '-0.0625rem',
  },
  // Both end labels stick to the pane's edge: a long row makes the lines wider than the pane.
  '.cm-apiary-compose-type': {
    float: 'right',
    position: 'sticky',
    insetInlineEnd: 0,
    paddingInline: vars.space[3],
    fontSize: typography.codeSmall.fontSize,
    color: vars.text.tertiary,
    userSelect: 'none',
  },
  '.cm-apiary-compose-unused': {
    display: 'flex',
    alignItems: 'center',
    // The 6px is CodeMirror's own padding at the start of a line.
    paddingInlineStart: 'calc(6px + var(--apiary-compose-indent))',
    lineHeight: '1.625rem',
    color: vars.text.secondary,
    whiteSpace: 'pre',
    cursor: 'pointer',
  },
  '.cm-apiary-compose-unused:hover': { color: vars.text.primary },
  '.cm-apiary-compose-unused-type': {
    marginInlineStart: '1ch',
    color: vars.text.tertiary,
  },
  '.cm-apiary-compose-usage': {
    position: 'sticky',
    insetInlineEnd: 0,
    marginInlineStart: 'auto',
    background: vars.bg.surface,
    paddingInline: `${vars.space[4]} ${vars.space[3]}`,
    fontSize: typography.codeSmall.fontSize,
    color: vars.text.tertiary,
  },
});

/**
 * The Compose view of an operation: a ticked box before each picked field, and under each
 * selection the fields it leaves out, each with an empty box. A tick calls `onToggle`; the text
 * stays an editor, so the operation can still be typed.
 */
export const composeExtension = (config: ComposeConfig): Extension => [
  composeConfig.of(config),
  composeField,
  composeNumbers,
  composeTheme,
];
