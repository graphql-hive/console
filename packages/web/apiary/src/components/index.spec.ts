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
    ]);
  });

  it('exports the state entrypoint', async () => {
    const state = await import('../state/index');

    expect(Object.keys(state).sort()).toEqual([
      'ApiaryProvider',
      'ApiaryStoreContext',
      'LOCAL_ENDPOINT',
      'defaultLabels',
      'parseSavedDocuments',
      'parseSavedHeaders',
      'parseSavedRecentRuns',
      'parseSavedSettings',
      'useApiaryStore',
      'useAppStore',
      'useInstanceAttr',
      'useLabels',
      'useOperation',
    ]);
  });

  // Resolved through the package's own exports map, so a broken subpath is
  // caught here rather than by a consumer.
  it('resolves the published subpaths', async () => {
    await expect(import('../state')).resolves.toBeDefined();
    await expect(import('.')).resolves.toBeDefined();
  });
});
