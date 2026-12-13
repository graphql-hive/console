import { buildSchema } from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import { EditorView } from '@codemirror/view';
import { composeExtension } from './compose';

const schema = buildSchema(`
  type Product { upc: ID!, name: String, brand: String }
  type Query { product(upc: ID!): Product }
`);

const query = `query {
  product(upc: "1") {
    upc
  }
}`;

describe('composeExtension', () => {
  it('draws a box per field and asks to toggle the one that is clicked, in its operation', () => {
    const onToggle = vi.fn();
    const view = new EditorView({
      doc: query,
      parent: document.body,
      extensions: composeExtension({ schema, unusedFields: true, emptyRoot: 'query', onToggle }),
    });

    expect(view.dom.querySelectorAll('[role="checkbox"][aria-checked="true"]')).toHaveLength(2);
    expect(view.dom.querySelector('.cm-apiary-compose-type')?.textContent).toBe('Product');

    view.dom
      .querySelector('[aria-label="brand"]')
      ?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));

    expect(onToggle).toHaveBeenCalledWith({ rootOperation: 'query', path: ['product', 'brand'] });
    // The caret goes to the brace that closes the selection, inside the operation.
    expect(view.state.selection.main.head).toBe(query.indexOf('  }') + 2);

    view.destroy();
  });
});
