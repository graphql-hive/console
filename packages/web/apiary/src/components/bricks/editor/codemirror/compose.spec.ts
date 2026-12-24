import { buildSchema } from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import { composeExtension } from './compose';
import { createEditorView } from './setup';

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
    // The editor's own setup, so the line numbers are the ones the editor already has.
    const view = createEditorView({
      doc: query,
      parent: document.body,
      language: 'graphql',
      schema,
      readOnly: false,
      dark: false,
      extensions: composeExtension({
        schema,
        unusedFields: true,
        emptyRoot: 'query',
        fields: {
          annotations: new Map([['Product.brand', { value: '4.1k requests' }]]),
          tags: new Map([['Product.brand', { label: 'Payments' }]]),
        },
        onToggle,
      }),
    });

    expect(view.dom.querySelectorAll('[role="checkbox"][aria-checked="true"]')).toHaveLength(2);
    expect(view.dom.querySelector('.cm-apiary-compose-type')?.textContent).toBe('Product');
    // The two unused fields of Product take lines 4 and 5, so the brace under them is line 6.
    expect(view.dom.querySelector('.cm-apiary-compose-numbers')?.textContent).toBe('45');
    const brand = view.dom.querySelector('[aria-label="brand"]')?.textContent;
    expect(brand).toContain('Payments');
    expect(brand).toContain('4.1k requests');

    view.dom
      .querySelector('[aria-label="brand"]')
      ?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));

    expect(onToggle).toHaveBeenCalledWith({ rootOperation: 'query', path: ['product', 'brand'] });
    // The caret goes to the brace that closes the selection, inside the operation.
    expect(view.state.selection.main.head).toBe(query.indexOf('  }') + 2);
    // And the editor has the focus, so the arrow keys work straight after a click.
    expect(view.hasFocus).toBe(true);

    view.destroy();
  });
});
