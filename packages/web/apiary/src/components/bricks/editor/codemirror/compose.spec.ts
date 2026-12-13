import { buildSchema } from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import { composeExtension, usageLabel } from './compose';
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

describe('usageLabel', () => {
  it('words a count, a zero and a field the host has no count for', () => {
    const usage = {
      period: '30d',
      counts: { 'Product.brand': 4100, 'Product.name': 0, 'Query.a': 1 },
    };

    expect(usageLabel(usage, 'Product.brand')).toBe('4.1k requests');
    expect(usageLabel(usage, 'Product.name')).toBe('no requests in 30d');
    expect(usageLabel(usage, 'Query.a')).toBe('1 request');
    expect(usageLabel(usage, 'Product.upc')).toBeUndefined();
  });
});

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
        fieldUsage: { period: '30d', counts: { 'Product.brand': 4100 } },
        onToggle,
      }),
    });

    expect(view.dom.querySelectorAll('[role="checkbox"][aria-checked="true"]')).toHaveLength(2);
    expect(view.dom.querySelector('.cm-apiary-compose-type')?.textContent).toBe('Product');
    // The two unused fields of Product take lines 4 and 5, so the brace under them is line 6.
    expect(view.dom.querySelector('.cm-apiary-compose-numbers')?.textContent).toBe('45');
    expect(view.dom.querySelector('[aria-label="brand"]')?.textContent).toBe(
      'brandString4.1k requests',
    );

    view.dom
      .querySelector('[aria-label="brand"]')
      ?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));

    expect(onToggle).toHaveBeenCalledWith({ rootOperation: 'query', path: ['product', 'brand'] });
    // The caret goes to the brace that closes the selection, inside the operation.
    expect(view.state.selection.main.head).toBe(query.indexOf('  }') + 2);

    view.destroy();
  });
});
