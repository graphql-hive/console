import { describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
// Only the two entry points, as a host outside this package has them.
import { Lab } from './components';
import {
  ApiaryProvider,
  parseSavedDocuments,
  parseSavedHeaders,
  useAppStore,
  type ApiaryOnChange,
  type ApiaryProviderProps,
  type SavedDocuments,
  type SavedHeaders,
  type TransportFactory,
} from './state';

const query = 'query Hello {\n  hello\n}\n';

const Response = () => <output data-testid="response">{useAppStore.use.response()}</output>;

const host = (props: Partial<ApiaryProviderProps> = {}) => {
  const sent: Record<string, string>[] = [];
  const transport: TransportFactory = options => ({
    async *execute() {
      sent.push({ ...options.headers });
      yield await Promise.resolve({ data: { hello: 'world' } });
    },
  });
  const saved: { documents?: SavedDocuments; headers?: SavedHeaders } = {};
  const onChange: ApiaryOnChange = {
    documents: next => (saved.documents = next),
    headers: next => (saved.headers = next),
  };
  const view = render(
    <ApiaryProvider
      connection={{ endpoint: 'https://api.example.com/graphql', headers: { 'x-client': 'docs' } }}
      defaults={{ query }}
      setup={{ transport }}
      onChange={onChange}
      {...(props as object)}
    >
      <Lab />
      <Response />
    </ApiaryProvider>,
  );
  return { ...view, sent, saved };
};

const run = async (name: RegExp, runs: number, sent: unknown[]) => {
  fireEvent.click(screen.getByRole('button', { name }));
  await waitFor(() => expect(sent).toHaveLength(runs));
};

describe('Apiary in a host', () => {
  it('shows the document, runs it and shows the answer', async () => {
    const { container, sent } = host();

    expect(container.textContent).toContain('query Hello');
    await run(/^Run/, 1, sent);

    await waitFor(() => expect(screen.getByTestId('response').textContent).toContain('world'));
    expect(sent[0]).toEqual({ 'x-client': 'docs' });
  });

  it('stops sending a provided header that is turned off, and starts there on the next visit', async () => {
    const first = host();

    fireEvent.click(
      within(screen.getByRole('group', { name: 'Headers' })).getAllByRole('button')[0]!,
    );
    fireEvent.click(await screen.findByRole('switch', { name: 'Send x-client' }));
    await run(/^Run/, 1, first.sent);
    expect(first.sent[0]).toEqual({});

    cleanup();
    const stored = JSON.parse(JSON.stringify(first.saved)) as Record<string, unknown>;
    const second = host({
      defaults: {
        ...parseSavedDocuments(stored.documents),
        headers: parseSavedHeaders(stored.headers),
      },
    });

    expect(second.container.textContent).toContain('query Hello');
    await run(/^Run/, 1, second.sent);
    expect(second.sent[0]).toEqual({});
  });

  it('says what the host tells it to', () => {
    host({ labels: { documentPane: { runOperation: name => `Send ${name}` } } });

    expect(screen.getByRole('button', { name: /^Send/ })).toBeDefined();
  });
});
