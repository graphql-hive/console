import {
  defaultCopyLinkButtonLabels,
  type CopyLinkButtonLabels,
} from '../components/bricks/copy-link-button/copy-link-button.labels';
import {
  defaultDocumentGroupLabels,
  type DocumentGroupLabels,
} from '../components/bricks/document-group/document-group.labels';
import { defaultEditorLabels, type EditorLabels } from '../components/bricks/editor/editor.labels';
import {
  defaultEnvVariablesEditorLabels,
  type EnvVariablesEditorLabels,
} from '../components/bricks/env-variables-editor/env-variables-editor.labels';
import {
  defaultExtensionsEditorLabels,
  type ExtensionsEditorLabels,
} from '../components/bricks/extensions-editor/extensions-editor.labels';
import {
  defaultFieldSearchLabels,
  type FieldSearchLabels,
} from '../components/bricks/field-search/field-search.labels';
import {
  defaultHeadersEditorLabels,
  type HeadersEditorLabels,
} from '../components/bricks/headers-editor/headers-editor.labels';
import {
  defaultJsonEditorLabels,
  type JsonEditorLabels,
} from '../components/bricks/json-editor/json-editor.labels';
import {
  defaultLabBarLabels,
  type LabBarLabels,
} from '../components/bricks/lab-bar/lab-bar.labels';
import {
  defaultLabPanelLabels,
  type LabPanelLabels,
} from '../components/bricks/lab-panel/lab-panel.labels';
import {
  defaultOperationsListLabels,
  type OperationsListLabels,
} from '../components/bricks/operations-list/operations-list.labels';
import {
  defaultPreflightApprovalLabels,
  type PreflightApprovalLabels,
} from '../components/bricks/preflight-approval/preflight-approval.labels';
import {
  defaultPreflightEditorLabels,
  type PreflightEditorLabels,
} from '../components/bricks/preflight-editor/preflight-editor.labels';
import {
  defaultPreflightPromptLabels,
  type PreflightPromptLabels,
} from '../components/bricks/preflight-prompt/preflight-prompt.labels';
import { defaultRunnerLabels, type RunnerLabels } from '../components/bricks/runner/runner.labels';
import {
  defaultSchemaBrowserLabels,
  type SchemaBrowserLabels,
} from '../components/bricks/schema-browser/schema-browser.labels';
import {
  defaultSchemaTreeLabels,
  type SchemaTreeLabels,
} from '../components/bricks/schema-tree/schema-tree.labels';
import {
  defaultSdlDiffLabels,
  type SdlDiffLabels,
} from '../components/bricks/sdl-diff/sdl-diff.labels';
import {
  defaultSdlEditorLabels,
  type SdlEditorLabels,
} from '../components/bricks/sdl-editor/sdl-editor.labels';
import { defaultSdlLabels, type SdlLabels } from '../components/bricks/sdl-shared/sdl.labels';
import {
  defaultVariablesEditorLabels,
  type VariablesEditorLabels,
} from '../components/bricks/variables-editor/variables-editor.labels';
import {
  defaultVariablesFormLabels,
  type VariablesFormLabels,
} from '../components/bricks/variables-form/variables-form.labels';
import {
  defaultDocumentPaneLabels,
  type DocumentPaneLabels,
} from '../components/panes/document-pane/document-pane.labels';
import {
  defaultQueryPlanLabels,
  type QueryPlanLabels,
} from '../components/panes/response-pane/query-plan/query-plan.labels';
import {
  defaultResponsePaneLabels,
  type ResponsePaneLabels,
} from '../components/panes/response-pane/response-pane.labels';
import {
  defaultResizerLabels,
  type ResizerLabels,
} from '../components/primitives/resizer/resizer.labels';
import { defaultShortcutsLabels, type ShortcutsLabels } from '../keyboard/shortcuts.labels';
import { defaultCollectionsLabels, type CollectionsLabels } from '../state/collections.labels';
import { defaultToastsLabels, type ToastsLabels } from '../state/own-toasts.labels';

/**
 * Everything Apiary says, one section per piece. Apiary ships English; a host overrides any string
 * from the provider's `labels`, and a placement from a component's own `labels` prop.
 */
export type ApiaryLabels = {
  labBar: LabBarLabels;
  copyLinkButton: CopyLinkButtonLabels;
  labPanel: LabPanelLabels;
  documentGroup: DocumentGroupLabels;
  documentPane: DocumentPaneLabels;
  operationsList: OperationsListLabels;
  collections: CollectionsLabels;
  responsePane: ResponsePaneLabels;
  queryPlan: QueryPlanLabels;
  variablesForm: VariablesFormLabels;
  variablesEditor: VariablesEditorLabels;
  headersEditor: HeadersEditorLabels;
  extensionsEditor: ExtensionsEditorLabels;
  envVariablesEditor: EnvVariablesEditorLabels;
  preflightEditor: PreflightEditorLabels;
  preflightApproval: PreflightApprovalLabels;
  preflightPrompt: PreflightPromptLabels;
  schemaTree: SchemaTreeLabels;
  schemaBrowser: SchemaBrowserLabels;
  fieldSearch: FieldSearchLabels;
  editor: EditorLabels;
  sdl: SdlLabels;
  sdlDiff: SdlDiffLabels;
  sdlEditor: SdlEditorLabels;
  jsonEditor: JsonEditorLabels;
  shortcuts: ShortcutsLabels;
  resizer: ResizerLabels;
  runner: RunnerLabels;
  toasts: ToastsLabels;
};

/** The strings a host changes. Every other string keeps its default. */
export type ApiaryLabelsOverride = {
  [Section in keyof ApiaryLabels]?: Partial<ApiaryLabels[Section]>;
};

export const defaultLabels: ApiaryLabels = {
  labBar: defaultLabBarLabels,
  copyLinkButton: defaultCopyLinkButtonLabels,
  labPanel: defaultLabPanelLabels,
  documentGroup: defaultDocumentGroupLabels,
  documentPane: defaultDocumentPaneLabels,
  operationsList: defaultOperationsListLabels,
  collections: defaultCollectionsLabels,
  responsePane: defaultResponsePaneLabels,
  queryPlan: defaultQueryPlanLabels,
  variablesForm: defaultVariablesFormLabels,
  variablesEditor: defaultVariablesEditorLabels,
  headersEditor: defaultHeadersEditorLabels,
  extensionsEditor: defaultExtensionsEditorLabels,
  envVariablesEditor: defaultEnvVariablesEditorLabels,
  preflightEditor: defaultPreflightEditorLabels,
  preflightApproval: defaultPreflightApprovalLabels,
  preflightPrompt: defaultPreflightPromptLabels,
  schemaTree: defaultSchemaTreeLabels,
  schemaBrowser: defaultSchemaBrowserLabels,
  fieldSearch: defaultFieldSearchLabels,
  editor: defaultEditorLabels,
  sdl: defaultSdlLabels,
  sdlDiff: defaultSdlDiffLabels,
  sdlEditor: defaultSdlEditorLabels,
  jsonEditor: defaultJsonEditorLabels,
  shortcuts: defaultShortcutsLabels,
  resizer: defaultResizerLabels,
  runner: defaultRunnerLabels,
  toasts: defaultToastsLabels,
};

/** The defaults with the host's strings over them, section by section. */
export const mergeLabels = (override: ApiaryLabelsOverride | undefined): ApiaryLabels => {
  if (!override) return defaultLabels;
  const merged: Record<string, unknown> = { ...defaultLabels };
  for (const [section, strings] of Object.entries(override)) {
    if (strings) merged[section] = { ...defaultLabels[section as keyof ApiaryLabels], ...strings };
  }
  return merged as ApiaryLabels;
};

/** Whether two overrides say the same, so a host can pass a fresh object each render. */
export const sameLabels = (
  a: ApiaryLabelsOverride | undefined,
  b: ApiaryLabelsOverride | undefined,
) => {
  if (a === b) return true;
  if (!a || !b) return false;
  const sections = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof ApiaryLabels>;
  for (const section of sections) {
    const left = (a[section] ?? {}) as Record<string, unknown>;
    const right = (b[section] ?? {}) as Record<string, unknown>;
    const keys = Object.keys(left);
    if (keys.length !== Object.keys(right).length) return false;
    if (keys.some(key => left[key] !== right[key])) return false;
  }
  return true;
};

export type {
  LabBarLabels,
  CopyLinkButtonLabels,
  LabPanelLabels,
  DocumentGroupLabels,
  DocumentPaneLabels,
  OperationsListLabels,
  ResponsePaneLabels,
  QueryPlanLabels,
  VariablesFormLabels,
  VariablesEditorLabels,
  HeadersEditorLabels,
  ExtensionsEditorLabels,
  EnvVariablesEditorLabels,
  PreflightEditorLabels,
  PreflightApprovalLabels,
  PreflightPromptLabels,
  SchemaTreeLabels,
  SchemaBrowserLabels,
  FieldSearchLabels,
  EditorLabels,
  SdlLabels,
  SdlDiffLabels,
  SdlEditorLabels,
  JsonEditorLabels,
  ShortcutsLabels,
  ResizerLabels,
  RunnerLabels,
};
