import { useLabels } from '../../../labels/use-labels';
import { useAppPick } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { parseExtensions } from '../../../store';
import { useEditorActions } from '../editor/editor-actions-context';
import { editorActions } from '../editor/format';
import { Json5Field } from '../json5-field/json5-field';
import type { ExtensionsEditorLabels } from './extensions-editor.labels';
import { extensionsEditorStyles as styles } from './extensions-editor.css';

export type ExtensionsEditorProps = {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<ExtensionsEditorLabels>;
};

/** The document's extensions as JSON5, sent as the request's `extensions`. */
export const ExtensionsEditor = ({ labels: own }: ExtensionsEditorProps = {}) => {
  const labels = useLabels('extensionsEditor', own);
  const { extensions, setExtensions } = useAppPick('extensions', 'setExtensions');
  const parsed = parseExtensions(extensions);
  const instanceAttr = useInstanceAttr();
  const actions = useEditorActions(editorActions);

  return (
    <div {...instanceAttr} className={styles.container}>
      <div className={styles.head}>
        <div className={styles.title}>{labels.title}</div>
        <div className={styles.rule} />
      </div>
      <Json5Field
        value={extensions}
        onChange={setExtensions}
        label={labels.title}
        frame="bordered"
        height={160}
        error={parsed.ok ? undefined : labels.invalid}
        actions={actions}
      />
    </div>
  );
};
