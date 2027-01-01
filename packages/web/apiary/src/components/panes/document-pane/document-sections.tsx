import { FilterChip } from '@graphql-hive/honeycomb-primitives';
import { ExtensionsEditor } from '../../bricks/extensions-editor/extensions-editor';
import { HeadersEditor } from '../../bricks/headers-editor/headers-editor';
import { VariablesForm } from '../../bricks/variables-form/variables-form';
import type { LabDocumentSection } from './document-pane';
import type { DocumentPaneLabels } from './document-pane.labels';
import { Panel } from './panel';

type DocumentSectionsProps = {
  /** The chips shown, in the order Variables, Headers, Extensions. */
  sections: readonly LabDocumentSection[];
  /** How many of each are set. */
  counts: Record<LabDocumentSection, number>;
  variables: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** The variable to put the focus on, for a Run that found one missing. */
    focus?: { name: string; nonce: number };
    /** A variable with lists or objects inside it indents, so its form gets a wider panel. */
    wide: boolean;
  };
  onRun: () => void;
  runKeys: readonly string[];
  labels: DocumentPaneLabels;
};

/**
 * What the operation is sent with, as chips at the foot of the editor: Variables, Headers and
 * Extensions. Each shows how many are set and opens its editor upward.
 */
export const DocumentSections = ({
  sections,
  counts,
  variables,
  onRun,
  runKeys,
  labels,
}: DocumentSectionsProps) => (
  <>
    {sections.includes('variables') ? (
      <FilterChip
        surface="flat"
        chip={{
          name: labels.variables,
          icon: 'brackets-curly',
          value: counts.variables,
          panel: {
            kind: 'menu',
            side: 'top',
            open: variables.open,
            onOpenChange: variables.onOpenChange,
            content: (
              <Panel onRun={onRun} runKeys={runKeys} wide={variables.wide} labels={labels}>
                <VariablesForm focus={variables.focus} />
              </Panel>
            ),
          },
        }}
      />
    ) : null}
    {sections.includes('headers') ? (
      <FilterChip
        surface="flat"
        chip={{
          name: labels.headers,
          icon: 'list-dashes',
          value: counts.headers,
          panel: {
            kind: 'menu',
            side: 'top',
            content: (
              <Panel onRun={onRun} runKeys={runKeys} labels={labels}>
                <HeadersEditor />
              </Panel>
            ),
          },
        }}
      />
    ) : null}
    {sections.includes('extensions') ? (
      <FilterChip
        surface="flat"
        chip={{
          name: labels.extensions,
          icon: 'puzzle-piece',
          value: counts.extensions,
          panel: {
            kind: 'menu',
            side: 'top',
            content: (
              <Panel onRun={onRun} runKeys={runKeys} wide labels={labels}>
                <ExtensionsEditor />
              </Panel>
            ),
          },
        }}
      />
    ) : null}
  </>
);
