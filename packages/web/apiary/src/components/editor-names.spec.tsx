import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { renderWithProvider } from '../test-utils/render-with-provider';
import { EnvVariablesEditor } from './bricks/env-variables-editor/env-variables-editor';
import { HeadersEditor } from './bricks/headers-editor/headers-editor';
import { PreflightEditor } from './bricks/preflight-editor/preflight-editor';
import { SdlDiff } from './bricks/sdl-diff/sdl-diff';
import { SdlViewer } from './bricks/sdl-viewer/sdl-viewer';
import { VariablesEditor } from './bricks/variables-editor/variables-editor';
import { DocumentPane } from './panes/document-pane/document-pane';
import { ResponseJson } from './panes/response-pane/response-json';

const sdl = 'type Query { a: Int }';

// An editor is a text box, and a text box without a name is read out as just "edit text".
const placed: [name: string, ui: () => ReactElement, open?: () => void][] = [
  ['Operation', () => <DocumentPane />],
  ['Variables', () => <VariablesEditor />],
  [
    'Headers for all documents as JSON',
    () => <HeadersEditor />,
    () =>
      fireEvent.click(
        within(screen.getByRole('group', { name: 'All documents' })).getByRole('button', {
          name: 'JSON',
        }),
      ),
  ],
  ['Env variables', () => <EnvVariablesEditor />],
  ['Preflight script', () => <PreflightEditor />],
  ['Response as JSON', () => <ResponseJson response="{}" result={{}} />],
  ['Schema', () => <SdlViewer sdl={sdl} />],
  ['Schema changes', () => <SdlDiff before={sdl} after={sdl} view="full" />],
];

describe('editors Apiary places', () => {
  it.each(placed)('names the %s editor', async (name, ui, open) => {
    renderWithProvider(ui());
    open?.();

    // The diff is drawn once its comparison is done.
    expect(await screen.findByRole('textbox', { name })).toBeDefined();
  });
});
