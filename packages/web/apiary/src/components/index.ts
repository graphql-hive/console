// The editing surface, fully prop-driven and usable on its own.
export { Editor } from './bricks/editor/editor';
export type { EditorProps } from './bricks/editor/editor';
export type { EditorAction, EditorFormat } from './bricks/editor/format';
// Code to read in place, on Editor.
export { CodeView } from './bricks/code-view/code-view';
export type { CodeViewProps } from './bricks/code-view/code-view';
// What DocumentPane adds to Editor, for hosts building their own operation editor.
export { useOperationExtensions } from './bricks/editor/hooks/use-operation-extensions';
export type { UseOperationExtensionsParams } from './bricks/editor/hooks/use-operation-extensions';

// A read-only schema viewer, prop-driven like Editor.
export { SdlViewer } from './bricks/sdl-viewer/sdl-viewer';
export type { SdlViewerProps } from './bricks/sdl-viewer/sdl-viewer';
export type { SdlAnnotation, SdlTag } from './bricks/sdl-shared/line-state';
export type { SdlMessage } from './bricks/sdl-shared/message-rows';
export type { Coordinate as SdlCoordinate } from './bricks/sdl-shared/sdl-index';

// What changed between two SDL documents, prop-driven like Editor.
export { SdlDiff } from './bricks/sdl-diff/sdl-diff';
export type { SdlDiffProps, SdlDiffResult } from './bricks/sdl-diff/sdl-diff';
export type { SdlRow, SdlSide } from './bricks/sdl-shared/sdl-rows';

// Editable SDL and JSON with problems under their lines, reported to the host.
export { SdlEditor } from './bricks/sdl-editor/sdl-editor';
export type { SdlEditorProps } from './bricks/sdl-editor/sdl-editor';
export { JsonEditor } from './bricks/json-editor/json-editor';
export type { JsonEditorProps } from './bricks/json-editor/json-editor';
export type { JsonSchema } from './bricks/json-editor/diagnose-json';
export type { EditorDiagnostic } from './bricks/sdl-shared/diagnostics';

// Bricks. Each reads its configuration from the surrounding ApiaryProvider.
export { DocumentGroup } from './bricks/document-group/document-group';
export type { DocumentGroupProps } from './bricks/document-group/document-group';
export { LabPanel } from './bricks/lab-panel/lab-panel';
export type { LabPanelProps, LabPanelTab } from './bricks/lab-panel/lab-panel';
export { OperationsList } from './bricks/operations-list/operations-list';
export type {
  OperationCollection,
  OperationsListProps,
  SavedOperation,
} from './bricks/operations-list/operations-list';
export { SchemaBrowser } from './bricks/schema-browser/schema-browser';
export type { SchemaBrowserProps } from './bricks/schema-browser/schema-browser';
export { SchemaTree } from './bricks/schema-tree/schema-tree';
export type { SchemaTreeProps } from './bricks/schema-tree/schema-tree';
export { VariablesEditor } from './bricks/variables-editor/variables-editor';
export type { VariablesEditorProps } from './bricks/variables-editor/variables-editor';
export { EnvVariablesEditor } from './bricks/env-variables-editor/env-variables-editor';
export type { EnvVariablesEditorProps } from './bricks/env-variables-editor/env-variables-editor';
export { FieldSearch } from './bricks/field-search/field-search';
export type { FieldSearchProps } from './bricks/field-search/field-search';
export { Lab } from './bricks/lab/lab';
export type { LabProps } from './bricks/lab/lab';
export { LabBar } from './bricks/lab-bar/lab-bar';
export type { LabBarProps, LabSetting, LabTheme, LabView } from './bricks/lab-bar/lab-bar';
// Share links: the brick for LabBar's `end`, and the hook for a host's own Copy link.
export { CopyLinkButton } from './bricks/copy-link-button/copy-link-button';
export type { CopyLinkButtonProps } from './bricks/copy-link-button/copy-link-button';
export { useShareLink } from './bricks/copy-link-button/use-share-link';
export type {
  UseShareLinkOptions,
  UseShareLinkResult,
} from './bricks/copy-link-button/use-share-link';
export { PreflightEditor } from './bricks/preflight-editor/preflight-editor';
export type { PreflightEditorProps } from './bricks/preflight-editor/preflight-editor';
export { PreflightPrompt } from './bricks/preflight-prompt/preflight-prompt';
export type { PreflightPromptProps } from './bricks/preflight-prompt/preflight-prompt';
export { VariablesForm } from './bricks/variables-form/variables-form';
export { Runner } from './bricks/runner/runner';
export type { RunnerProps } from './bricks/runner/runner';
export { RunResult } from './bricks/runner/run-result';
export type { RunResultProps } from './bricks/runner/run-result';
export { RunBlock } from './bricks/runner/run-block';
export type { RunBlockProps } from './bricks/runner/run-block';
export type { RunnerLabels } from './bricks/runner/runner.labels';
export { Workspace } from './bricks/workspace/workspace';
export type { WorkspaceProps } from './bricks/workspace/workspace';

// Panes, for assembling a layout the bricks above do not cover.
export { DocumentPane } from './panes/document-pane/document-pane';
export type {
  DocumentPaneProps,
  LabDocumentSection,
  LabNoSchema,
} from './panes/document-pane/document-pane';
export { ResponsePane } from './panes/response-pane/response-pane';
export type { LabResponseTab, ResponsePaneProps } from './panes/response-pane/response-pane';

// Primitives a consumer can build their own controls from. Buttons, inputs and the rest come from
// honeycomb-primitives.
export { Resizer } from './primitives/resizer/resizer';
