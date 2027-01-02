import { describe, expect, it } from 'vitest';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { LOCAL_ENDPOINT, type ApiaryInitialState, type AppState } from '../../../store';
import { createTestStore, renderWithProvider } from '../../../test-utils/render-with-provider';
import { demoSchema, demoSearch } from '../../../testing/demo';
import { Lab, type LabProps } from './lab';

const renderLab = (
  props: LabProps = {},
  initial: ApiaryInitialState = {},
  options: Parameters<typeof createTestStore>[1] = {},
) => {
  const store = createTestStore(
    { endpoint: LOCAL_ENDPOINT, schema: demoSchema, query: demoSearch.query, ...initial },
    options,
  );
  renderWithProvider(<Lab {...props} />, { store });
  return store;
};

const show = (store: ReturnType<typeof createTestStore>, state: Partial<AppState>) =>
  act(() => store.setState(state));

const openSettings = () => fireEvent.click(screen.getByRole('button', { name: 'Lab settings' }));

describe('Lab props', () => {
  it('drops the view switch when view locks it', () => {
    renderLab({ view: 'panel' });
    expect(screen.queryByRole('button', { name: 'Inline fields' })).toBeNull();
  });

  it('shows only the settings asked for', () => {
    renderLab({ settings: ['timeout'] });
    openSettings();
    expect(screen.getByText('Timeout, in seconds')).toBeTruthy();
    expect(screen.queryByText('Credentials')).toBeNull();
    expect(screen.queryByText('Use GET for queries')).toBeNull();
    expect(screen.queryByText('Subscriptions')).toBeNull();
  });

  it('drops the gear with no settings and no themes', () => {
    renderLab({ settings: [], themes: [] });
    expect(screen.queryByRole('button', { name: 'Lab settings' })).toBeNull();
  });

  it('keeps the gear for Theme and Appearance with no request settings', () => {
    renderLab({ settings: [], themes: true });
    openSettings();
    expect(screen.getByText('Theme')).toBeTruthy();
    expect(screen.getByText('Appearance')).toBeTruthy();
    expect(screen.queryByText('Credentials')).toBeNull();
  });

  it('offers Appearance and no Theme when one theme is listed', () => {
    renderLab({ settings: [], themes: ['hive'] });
    openSettings();
    expect(screen.getByText('Appearance')).toBeTruthy();
    expect(screen.queryByText('Theme')).toBeNull();
  });

  it('never applies a saved theme that is not listed, and saves the first one given', async () => {
    const seen: (string | null)[] = [];
    const observer = new MutationObserver(() =>
      seen.push(document.documentElement.getAttribute('data-theme')),
    );
    observer.observe(document.documentElement, { attributes: true });
    const store = createTestStore({
      endpoint: LOCAL_ENDPOINT,
      schema: demoSchema,
      settings: { theme: 'synthwave', appearance: 'dark' },
    });
    const { unmount } = renderWithProvider(<Lab themes={['hive']} />, { store });
    await waitFor(() => expect(document.documentElement.getAttribute('data-theme')).toBe('dark'));
    expect(store.getState().theme).toBe('hive');
    unmount();
    observer.disconnect();
    expect(seen.some(value => value?.startsWith('synthwave'))).toBe(false);
  });

  it('moves the protocol to one the endpoint takes, and offers no choice of one', () => {
    const store = renderLab({ subscriptionProtocols: ['sse'] });
    expect(store.getState().subscriptionProtocol).toBe('sse');
    openSettings();
    expect(screen.queryByText('Subscriptions')).toBeNull();
  });

  it('offers only the panel tabs asked for', () => {
    renderLab({ panelTabs: ['schema', 'operations'] });
    const panel = screen.getByRole('group', { name: 'Panel' });
    expect(panel.textContent).toContain('Schema');
    expect(panel.textContent).toContain('Operations');
    expect(panel.textContent).not.toContain('Builder');
  });

  it('shows the one panel tab without a switch, even when the store is on another', () => {
    renderLab({ panelTabs: ['operations'] }, { panelTab: 'schema' });
    expect(screen.queryByRole('group', { name: 'Panel' })).toBeNull();
    expect(screen.getByPlaceholderText('Find an operation')).toBeTruthy();
  });

  it('shows only the document chips asked for', () => {
    renderLab({ documentSections: ['headers'] });
    expect(screen.getByRole('group', { name: 'Headers' })).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Variables' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Extensions' })).toBeNull();
  });

  it('offers only the response views asked for, and shows the first', () => {
    const store = renderLab({ responseTabs: ['json'] });
    show(store, { response: JSON.stringify({ data: { search: [] } }), responseView: 'table' });
    const views = within(screen.getByRole('tablist', { name: 'Response views' }));
    expect(
      views.getAllByRole('tab').map(tab => tab.getAttribute('aria-label') ?? tab.textContent),
    ).toEqual(['JSON']);
    expect(screen.getByRole('tab', { name: 'JSON' }).getAttribute('aria-selected')).toBe('true');
  });

  it('themes the page from Theme and Appearance, and puts back what was there after', async () => {
    document.documentElement.setAttribute('data-theme', 'light');
    const store = createTestStore({ endpoint: LOCAL_ENDPOINT, schema: demoSchema });
    const { unmount } = renderWithProvider(<Lab themes />, { store });
    act(() => store.getState().setThemeSettings({ theme: 'synthwave', appearance: 'dark' }));
    await waitFor(() =>
      expect(document.documentElement.getAttribute('data-theme')).toBe('synthwave-dark'),
    );
    act(() => store.getState().setThemeSettings({ theme: 'hive' }));
    await waitFor(() => expect(document.documentElement.getAttribute('data-theme')).toBe('dark'));
    unmount();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    document.documentElement.removeAttribute('data-theme');
  });

  it('puts the host’s own controls at the end of the bar', () => {
    renderLab({ end: <button type="button">Copy link</button> });
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeTruthy();
  });

  it('takes the bar’s strings from its labels', () => {
    renderLab({ labels: { envVariables: 'Environment' } });
    expect(screen.getByRole('button', { name: 'Environment' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Env variables' })).toBeNull();
  });

  it('leaves out the editor corner buttons not asked for', () => {
    renderLab({ editorActions: ['copy'] });
    expect(screen.getByRole('button', { name: 'Copy all' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Prettify' })).toBeNull();
  });

  it('says what the host gives when there is no schema, on the Schema and Builder tabs', () => {
    const noSchema = { title: 'Nothing published', body: 'Publish a schema first.' };
    const store = renderLab({ noSchema }, { schema: undefined });
    expect(screen.getByText('Nothing published')).toBeTruthy();
    act(() => store.getState().setPanelTab('builder'));
    expect(screen.getByText('Publish a schema first.')).toBeTruthy();
  });
});

describe('Lab', () => {
  it('opens the Operations tab on Mod+O', () => {
    const store = renderLab({}, { panelTab: 'schema' });
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Lab settings' }));
    fireEvent.keyDown(document, { key: 'o', ctrlKey: true });
    expect(store.getState().panelTab).toBe('operations');
  });

  it('warns before a mutation reaches the endpoint, and not while mocking', () => {
    const store = renderLab({}, { query: 'mutation Save {\n  save\n}\n' });
    const warning = 'This is a mutation. Running it changes data at the endpoint.';
    expect(screen.getByText(warning)).toBeTruthy();
    act(() => store.getState().setMock(true));
    expect(screen.queryByText(warning)).toBeNull();
  });

  it('says a run was answered with made-up data', async () => {
    const store = renderLab({}, { query: '{\n  __typename\n}\n' });
    act(() => store.getState().setMock(true));
    await act(() => store.getState().execute());
    expect(screen.getByRole('status').textContent).toBe('Mock');
    expect(screen.getByText('Made-up data built from the schema. Nothing was sent.')).toBeTruthy();
  });

  it('counts the headers from the endpoint and the ones Lab sent', () => {
    const store = renderLab();
    show(store, {
      response: JSON.stringify({ data: {} }),
      responseView: 'headers',
      exchange: {
        status: 200,
        requestHeaders: { accept: 'application/json' },
        responseHeaders: { 'content-type': 'application/json', date: 'today' },
      },
    });
    expect(screen.getByText('2 from the endpoint')).toBeTruthy();
    expect(screen.getByText('1 sent by Lab')).toBeTruthy();
  });

  it('links to the host’s help when the endpoint does not answer', () => {
    const store = renderLab(
      {},
      {},
      { data: { cors: { help: { label: 'How to allow requests', href: '#cors' } } } },
    );
    show(store, { status: 'error', error: 'Failed to fetch', errorKind: 'no-response' });
    expect(screen.getByRole('link', { name: 'How to allow requests' })).toBeTruthy();
  });

  it('says so when the Builder search finds nothing', () => {
    renderLab({}, { panelTab: 'builder' });
    fireEvent.click(screen.getByRole('button', { name: 'Search schema' }));
    fireEvent.change(screen.getByPlaceholderText('Search schema…'), {
      target: { value: 'zzzz' },
    });
    expect(screen.getByText('No fields match')).toBeTruthy();
  });

  it('says how to open an operation when every tab is closed', () => {
    const store = renderLab();
    act(() => {
      for (const document of store.getState().documents)
        store.getState().closeDocument(document.id);
    });
    expect(screen.getByText(/to open one from a collection or a recent run\./)).toBeTruthy();
    expect(screen.getByText('Open or start an operation, then run it.')).toBeTruthy();
  });
});
