import { describe, expect, it } from 'vitest';

/**
 * The public surface is this change's deliverable, and nothing else imports
 * through these barrels: previews and tests all use deep paths, and the package
 * ships raw source, so a dropped export fails no typecheck and no build.
 */
describe('public exports', () => {
  it('exports the documented components', async () => {
    const components = await import('./index');

    expect(Object.keys(components).sort()).toEqual([
      'CodeView',
      'CopyLinkButton',
      'DocumentGroup',
      'DocumentPane',
      'Editor',
      'EnvVariablesEditor',
      'FieldSearch',
      'JsonEditor',
      'Lab',
      'LabBar',
      'LabPanel',
      'OperationsList',
      'PreflightEditor',
      'PreflightPrompt',
      'Resizer',
      'ResponsePane',
      'RunBlock',
      'RunResult',
      'Runner',
      'SchemaBrowser',
      'SchemaTree',
      'SdlDiff',
      'SdlEditor',
      'SdlViewer',
      'VariablesEditor',
      'VariablesForm',
      'Workspace',
      'useOperationExtensions',
      'useShareLink',
    ]);
  });

  it('exports the state entrypoint', async () => {
    const state = await import('../state/index');

    expect(Object.keys(state).sort()).toEqual([
      'ApiaryProvider',
      'ApiaryStoreContext',
      'LOCAL_ENDPOINT',
      'PREFLIGHT_SANDBOX_BOOTSTRAP',
      'SHARE_LINK_MAX_LENGTH',
      'decodeSharedOperation',
      'defaultLabels',
      'encodeSharedOperation',
      'parseSavedCollections',
      'parseSavedDocuments',
      'parseSavedHeaders',
      'parseSavedRecentRuns',
      'parseSavedSettings',
      'useApiaryStore',
      'useAppPick',
      'useAppValue',
      'useInstanceAttr',
      'useLabels',
      'useOperation',
    ]);
  });
});
