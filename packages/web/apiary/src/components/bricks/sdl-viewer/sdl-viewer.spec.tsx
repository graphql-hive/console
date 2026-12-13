import { describe, expect, it, vi } from 'vitest';
import { foldAll, unfoldAll } from '@codemirror/language';
import { EditorView } from '@codemirror/view';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { goToDefinition } from '../sdl-shared/go-to-definition';
import { hoverCardSource, type HoverCard } from '../sdl-shared/hover-card';
import { selectLine } from '../sdl-shared/line-state';
import { SdlViewer } from './sdl-viewer';

// CodeMirror's DOM has no roles to query by.
const find = (root: HTMLElement, selector: string) => root.querySelector(selector);

const findAll = (root: HTMLElement, selector: string) => root.querySelectorAll(selector);

const text = (root: HTMLElement) => find(root, '.cm-content')?.textContent;

const viewOf = (root: HTMLElement) => {
  const dom = find(root, '.cm-editor');
  if (!(dom instanceof HTMLElement)) throw new Error('no editor');
  const view = EditorView.findFromDOM(dom);
  if (!view) throw new Error('no view');
  return view;
};

describe('SdlViewer', () => {
  it('shows SDL read-only, without ApiaryProvider', () => {
    const { container } = render(<SdlViewer sdl="type Query { a: Int }" />);

    expect(text(container)).toBe('type Query { a: Int }');
    expect(find(container, '.cm-content')?.getAttribute('contenteditable')).toBe('false');
  });

  it('colors SDL from the index', () => {
    const { container } = render(<SdlViewer sdl="type Query { a: Int }" />);

    expect(find(container, '.cm-sdl-keyword')?.textContent).toBe('type');
    expect(find(container, '.cm-sdl-field')?.textContent).toBe('a');
  });

  it('pretty-prints when asked', () => {
    const { container } = render(<SdlViewer sdl="type Query{a:Int}" format />);

    // One line element per printed line.
    expect(findAll(container, '.cm-line')).toHaveLength(3);
  });

  it('shows SDL that does not parse as is', () => {
    const { container } = render(<SdlViewer sdl="type Query {" format />);

    expect(text(container)).toBe('type Query {');
  });

  it('follows a new sdl prop', () => {
    const { container, rerender } = render(<SdlViewer sdl="type A { a: Int }" />);
    rerender(<SdlViewer sdl="scalar Date" />);

    expect(text(container)).toBe('scalar Date');
    expect(find(container, '.cm-sdl-type')?.textContent).toBe('Date');
  });

  describe('rows and annotations', () => {
    const sdl = 'type Query { user(id: ID!): User } type User { id: ID! name: String }';
    // Printed: 1 type Query {, 2 user(...), 3 }, 5 type User {, 6 id, 7 name

    // The column's hidden spacer row carries a marker too.
    const shown = (root: HTMLElement, selector: string) =>
      [...findAll(root, selector)].filter(
        element => !element.closest<HTMLElement>('.cm-gutterElement')?.style.visibility,
      );

    const rowText = (root: HTMLElement, selector: string) =>
      [...findAll(root, `.cm-line${selector}`)].map(line => line.textContent);

    it('shows annotations and tags, formatting on its own', () => {
      const { container } = render(
        <SdlViewer
          sdl={sdl}
          annotations={
            new Map([
              ['User.id', { value: '486.0K', ratio: 0.5 }],
              ['User.name', { value: 'unused', ratio: 0, error: '2.1% errors' }],
            ])
          }
          tags={new Map([['User.id', { label: 'shared' }]])}
        />,
      );

      expect(findAll(container, '.cm-line')).toHaveLength(8);
      const values = shown(container, '.cm-sdl-value');
      expect(values.map(value => value.textContent)).toEqual(['486.0K', 'unused']);
      expect(shown(container, '.cm-sdl-tag')[0]?.textContent).toBe('shared');
      expect(shown(container, '.cm-sdl-error').map(error => error.textContent)).toEqual([
        '2.1% errors',
      ]);
      const [fill] = shown(container, '.cm-sdl-bar > span');
      expect(fill instanceof HTMLElement && fill.style.width).toBe('50%');
    });

    it('has no annotation column without annotations or tags', () => {
      const { container } = render(<SdlViewer sdl={sdl} />);

      expect(find(container, '.cm-sdl-annotations')).toBeNull();
    });

    it('follows new annotations', () => {
      const { container, rerender } = render(<SdlViewer sdl={sdl} annotations={new Map()} />);
      rerender(<SdlViewer sdl={sdl} annotations={new Map([['Query.user', { value: '12' }]])} />);

      expect(shown(container, '.cm-sdl-value')[0]?.textContent).toBe('12');
    });

    it('dims rows by coordinate', () => {
      const { container, rerender } = render(
        <SdlViewer sdl={sdl} format dimmed={new Set(['User.id'])} />,
      );
      expect(rowText(container, '.cm-sdl-dimmed')).toEqual(['  id: ID!']);

      rerender(<SdlViewer sdl={sdl} format dimmed={new Set(['User'])} />);
      expect(rowText(container, '.cm-sdl-dimmed')).toEqual(['type User {']);
    });

    it('selects the row for the selected prop', () => {
      const onSelect = vi.fn();
      const { container, rerender } = render(
        <SdlViewer sdl={sdl} format selected="User.name" onSelect={onSelect} />,
      );
      expect(rowText(container, '.cm-sdl-selected')).toEqual(['  name: String']);

      rerender(<SdlViewer sdl={sdl} format selected="Query" onSelect={onSelect} />);
      expect(rowText(container, '.cm-sdl-selected')).toEqual(['type Query {']);
      // The host's own choice is not echoed back.
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('reports rows the user selects', () => {
      const onSelect = vi.fn();
      const { container } = render(<SdlViewer sdl={sdl} format onSelect={onSelect} />);
      const view = viewOf(container);

      act(() => view.dispatch({ effects: selectLine.of(2) }));
      expect(onSelect).toHaveBeenLastCalledWith('Query.user');

      act(() => view.dispatch({ effects: selectLine.of(4) }));
      expect(onSelect).toHaveBeenLastCalledWith(undefined);
    });

    it('selects the definition row on go-to-definition', () => {
      const onSelect = vi.fn();
      const { container } = render(<SdlViewer sdl={sdl} format onSelect={onSelect} />);
      const view = viewOf(container);
      const pos = view.state.doc.line(2).to - 1;

      act(() => {
        goToDefinition(view, pos);
      });
      expect(onSelect).toHaveBeenLastCalledWith('User');
      expect(rowText(container, '.cm-sdl-selected')).toEqual(['type User {']);
    });

    it('keeps the selection on its coordinate when the SDL changes', () => {
      const { container, rerender } = render(<SdlViewer sdl={sdl} format selected="User.name" />);
      rerender(<SdlViewer sdl={`type Extra { a: Int } ${sdl}`} format selected="User.name" />);

      expect(rowText(container, '.cm-sdl-selected')).toEqual(['  name: String']);
    });

    it('tints no row until one is selected', () => {
      const { container } = render(<SdlViewer sdl={sdl} format />);
      const active = find(container, '.cm-activeLine');
      if (!active) throw new Error('no active line');
      const background = () => getComputedStyle(active).backgroundColor;

      // The Editor's own active line color must not show through.
      expect(['transparent', 'rgba(0, 0, 0, 0)']).toContain(background());
    });

    it('shows a tag icon, and no bar without an annotation', async () => {
      const { container } = render(
        <SdlViewer
          sdl={sdl}
          tags={new Map([['User.id', { label: 'not in API', icon: 'eye-slash' }]])}
        />,
      );

      await vi.waitFor(() => expect(shown(container, '.cm-sdl-tag svg')).toHaveLength(1));
      expect(shown(container, '.cm-sdl-tag')[0]?.textContent).toBe('not in API');
      expect(shown(container, '.cm-sdl-bar')).toHaveLength(0);
    });

    it('collapses the column from the find bar', async () => {
      const onChange = vi.fn();
      const annotations = new Map([['User.id', { value: '486.0K' }]]);
      const { container, rerender } = render(
        <SdlViewer
          sdl={sdl}
          annotations={annotations}
          annotationLabel="Requests"
          onColumnCollapsedChange={onChange}
        />,
      );
      fireEvent.click(await screen.findByRole('button', { name: 'Hide Requests column' }));
      expect(onChange).toHaveBeenLastCalledWith(true);
      expect(shown(container, '.cm-sdl-value')).toHaveLength(0);
      expect(screen.queryByText('Requests')).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Show Requests column' }));
      expect(onChange).toHaveBeenLastCalledWith(false);
      expect(shown(container, '.cm-sdl-value')).toHaveLength(1);

      // Controlled: the prop wins.
      rerender(
        <SdlViewer
          sdl={sdl}
          annotations={annotations}
          annotationLabel="Requests"
          columnCollapsed
        />,
      );
      expect(shown(container, '.cm-sdl-value')).toHaveLength(0);
    });
  });

  describe('messages', () => {
    const sdl = 'type User {\n  id: ID!\n  name: String\n}';
    const needsDescription = {
      line: 2,
      tone: 'warning',
      text: 'User.id needs a description',
      code: 'require-description',
    } as const;

    // Lines and messages, in the order shown.
    const rows = (root: HTMLElement) =>
      [...findAll(root, '.cm-line, .cm-sdl-message')].map(row => row.textContent);

    it('shows a message under its line', () => {
      const { container } = render(<SdlViewer sdl={sdl} messages={[needsDescription]} />);

      expect(rows(container)).toEqual([
        'type User {',
        '  id: ID!',
        'User.id needs a descriptionrequire-description',
        '  name: String',
        '}',
      ]);
      screen.getByRole('img', { name: 'Warning' });
    });

    it('takes messages in any order, and keeps it within a line', () => {
      const { container } = render(
        <SdlViewer
          sdl={sdl}
          messages={[
            { line: 4, tone: 'warning', text: 'last' },
            { line: 2, tone: 'danger', text: 'first' },
            { line: 2, tone: 'warning', text: 'second' },
          ]}
        />,
      );

      expect([...findAll(container, '.cm-sdl-message')].map(row => row.textContent)).toEqual([
        'first',
        'second',
        'last',
      ]);
      screen.getByRole('img', { name: 'Error' });
    });

    it('ignores lines the document does not have', () => {
      const { container } = render(
        <SdlViewer sdl={sdl} messages={[0, 5].map(line => ({ ...needsDescription, line }))} />,
      );

      expect(find(container, '.cm-sdl-message')).toBeNull();
    });

    it('follows new messages and new SDL', () => {
      const { container, rerender } = render(<SdlViewer sdl={sdl} />);
      const messages = [needsDescription];
      rerender(<SdlViewer sdl={sdl} messages={messages} />);
      expect(rows(container)).toHaveLength(5);

      // Still under line 2 of the new text.
      rerender(<SdlViewer sdl={`scalar Date\n${sdl}`} messages={messages} />);
      expect(rows(container).slice(0, 3)).toEqual([
        'scalar Date',
        'type User {',
        'User.id needs a descriptionrequire-description',
      ]);

      rerender(<SdlViewer sdl={sdl} />);
      expect(rows(container)).toHaveLength(4);
    });

    it('keeps a folded row whole, and hides messages inside the fold', () => {
      const { container } = render(
        <SdlViewer
          sdl={sdl}
          messages={[
            { line: 1, tone: 'warning', text: 'on the opening line' },
            { line: 2, tone: 'warning', text: 'inside' },
            { line: 4, tone: 'warning', text: 'on the closing line' },
          ]}
        />,
      );
      const view = viewOf(container);
      act(() => {
        foldAll(view);
      });

      expect(rows(container)).toEqual([
        'type User {…}',
        'on the opening line',
        'on the closing line',
      ]);

      act(() => {
        unfoldAll(view);
      });
      expect(rows(container)).toHaveLength(7);
    });

    it('does not reformat on its own, so lines stay as given', () => {
      const { container } = render(
        <SdlViewer
          sdl={`\n\n${sdl}`}
          annotations={new Map()}
          messages={[{ ...needsDescription, line: 4 }]}
        />,
      );

      expect(rows(container).slice(3, 5)).toEqual([
        '  id: ID!',
        'User.id needs a descriptionrequire-description',
      ]);
    });
  });

  describe('find bar', () => {
    const sdl = 'type A { legacyId: ID legacyName: String } type B { legacy: Int }';

    const field = () => screen.findByRole('textbox', { name: 'Search this schema' });
    const count = () => screen.getByText(/ of \d+$/).textContent;
    const type = async (text: string) =>
      fireEvent.change(await field(), { target: { value: text } });

    it('shows the field and the column heading', async () => {
      render(<SdlViewer sdl={sdl} annotations={new Map()} annotationLabel="Requests" />);

      expect(((await field()) as HTMLInputElement).value).toBe('');
      screen.getByText('Requests');
      expect(screen.queryByRole('button', { name: 'Next match' })).toBeNull();
    });

    it('counts matches and moves to the first', async () => {
      const { container } = render(<SdlViewer sdl={sdl} format />);
      await type('legacy');

      await screen.findByText('1 of 3');
      expect(findAll(container, '.cm-searchMatch').length).toBe(3);
    });

    it('steps through matches with the buttons and Enter', async () => {
      render(<SdlViewer sdl={sdl} format />);
      await type('legacy');
      await screen.findByText('1 of 3');

      fireEvent.click(screen.getByRole('button', { name: 'Next match' }));
      expect(count()).toBe('2 of 3');

      fireEvent.keyDown(await field(), { key: 'Enter' });
      expect(count()).toBe('3 of 3');

      fireEvent.keyDown(await field(), { key: 'Enter', shiftKey: true });
      expect(count()).toBe('2 of 3');

      fireEvent.click(screen.getByRole('button', { name: 'Previous match' }));
      expect(count()).toBe('1 of 3');
    });

    it('leaves the typed text unselected, so typing carries on', async () => {
      render(<SdlViewer sdl={sdl} format />);
      const input = (await field()) as HTMLInputElement;
      input.focus();
      await type('legacy');
      await screen.findByText('1 of 3');
      expect(input.selectionStart).toBe(6);

      fireEvent.keyDown(input, { key: 'Enter' });
      expect(input.selectionStart).toBe(6);
    });

    it('says so when nothing matches and disables the arrows', async () => {
      render(<SdlViewer sdl={sdl} format />);
      await type('legasy');

      await screen.findByText('No matches');
      expect(screen.getByRole('button', { name: 'Next match' })).toHaveProperty('disabled', true);
      expect(screen.getByRole('button', { name: 'Previous match' })).toHaveProperty(
        'disabled',
        true,
      );
    });

    it('clears with Escape and the clear button', async () => {
      render(<SdlViewer sdl={sdl} format />);
      await type('legacy');
      fireEvent.keyDown(await field(), { key: 'Escape' });
      expect(((await field()) as HTMLInputElement).value).toBe('');

      await type('legacy');
      fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
      expect(((await field()) as HTMLInputElement).value).toBe('');
      expect(screen.queryByText(/of 3/)).toBeNull();
    });
  });

  describe('shell and navigation', () => {
    const sdl = 'type Query { user: User } type User { id: ID! }';

    it('shows placeholder lines while loading', () => {
      const { container } = render(<SdlViewer sdl="" loading status="ready" />);

      screen.getByText('Loading schema…');
      expect(screen.getByRole('textbox', { name: 'Search this schema' })).toHaveProperty(
        'disabled',
        true,
      );
      expect(find(container, '[aria-busy="true"]')).not.toBeNull();
      expect(screen.getByRole('button', { name: 'Copy SDL' })).toHaveProperty('disabled', true);
      expect(screen.queryByText('No composed schema yet')).toBeNull();
    });

    it('shows the empty state for blank SDL', () => {
      const { rerender } = render(<SdlViewer sdl="  " />);
      screen.getByText('No composed schema yet');

      rerender(<SdlViewer sdl="" empty="Nothing published" />);
      screen.getByText('Nothing published');

      rerender(<SdlViewer sdl={sdl} empty="Nothing published" />);
      expect(screen.queryByText('Nothing published')).toBeNull();
    });

    it('shows the footer only with a status', () => {
      const { rerender } = render(<SdlViewer sdl={sdl} />);
      expect(screen.queryByRole('button', { name: 'Copy SDL' })).toBeNull();

      rerender(<SdlViewer sdl={sdl} status="2 types" />);
      screen.getByText('2 types');
    });

    it('copies the SDL as shown', async () => {
      const writeText = vi.fn(() => Promise.resolve());
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText },
        configurable: true,
      });
      render(<SdlViewer sdl="type Query{a:Int}" format status="" />);

      fireEvent.click(screen.getByRole('button', { name: 'Copy SDL' }));
      await screen.findByText('Copied');
      expect(writeText).toHaveBeenCalledWith('type Query {\n  a: Int\n}');
    });

    it('links type names without following them on a plain click', () => {
      const { rerender } = render(<SdlViewer sdl={sdl} typeHref={name => `/types/${name}`} />);
      const [link] = screen.getAllByRole('link', { name: 'User' });
      if (!link) throw new Error('no link');
      expect(link.getAttribute('href')).toBe('/types/User');

      // fireEvent returns false when the default was prevented.
      expect(fireEvent.click(link)).toBe(false);
      expect(fireEvent.click(link, { metaKey: true })).toBe(false);
      expect(fireEvent.click(link, { metaKey: true, shiftKey: true })).toBe(true);

      rerender(<SdlViewer sdl={sdl} />);
      expect(screen.queryByRole('link')).toBeNull();
    });

    it('reveals a coordinate once per nonce', () => {
      const scroll = vi.spyOn(EditorView, 'scrollIntoView');
      const { rerender } = render(
        <SdlViewer sdl={sdl} format reveal={{ coordinate: 'User', nonce: 1 }} />,
      );
      // Printed: line 5 is "type User {", at offset 29.
      expect(scroll).toHaveBeenCalledTimes(1);
      expect(scroll.mock.calls[0]?.[0]).toBe(29);

      rerender(<SdlViewer sdl={sdl} format reveal={{ coordinate: 'User', nonce: 1 }} />);
      expect(scroll).toHaveBeenCalledTimes(1);

      rerender(<SdlViewer sdl={sdl} format reveal={{ coordinate: 'User', nonce: 2 }} />);
      expect(scroll).toHaveBeenCalledTimes(2);
      scroll.mockRestore();
    });

    it('offers a hover card only for lines the host has content for', () => {
      const { container } = render(<SdlViewer sdl={sdl} format />);
      const dom = find(container, '.cm-editor');
      const view = dom instanceof HTMLElement && EditorView.findFromDOM(dom);
      if (!view) throw new Error('no view');
      let card: HoverCard | null = null;
      const source = hoverCardSource(
        coordinate => (coordinate === 'User.id' ? 'card' : null),
        update => (card = update(card)),
      );
      const lineOf = (text: string) => {
        for (let n = 1; n <= view.state.doc.lines; n++) {
          const line = view.state.doc.line(n);
          if (line.text.trim().startsWith(text)) return line;
        }
        throw new Error(`no line ${text}`);
      };

      const id = lineOf('id:');
      const tooltip = source(view, id.to - 1, 1);
      if (!tooltip || tooltip instanceof Promise || !('create' in tooltip)) {
        throw new Error('no card');
      }
      // Anchored at the text's start, held open along the whole line.
      expect(tooltip.pos).toBe(id.from + 2);
      expect(tooltip.end).toBe(id.to);

      const shown = tooltip.create(view);
      expect(card).toEqual({
        dom: shown.dom,
        side: 'after',
        coordinate: 'User.id',
      });
      shown.destroy?.();
      expect(card).toBeNull();

      // No content, and no coordinate, mean no card.
      expect(source(view, lineOf('user:').from + 3, 1)).toBeNull();
      expect(source(view, lineOf('}').from, 1)).toBeNull();
    });
  });
});
