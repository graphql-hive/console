import { scope } from '../../../theme/scope';
import { ResponsePane } from '../../panes/response-pane/response-pane';
import { Resizer } from '../../primitives/resizer/resizer';
import { DocumentGroup } from '../document-group/document-group';
import { editorGroupStyles } from './editor-group.css';

/**
 * The open documents and the response, split. Schema, endpoint and the starting document come
 * from the surrounding ApiaryProvider rather than props: two ways to set the same
 * thing would race through effect ordering, and the prop path used to overwrite
 * whatever the user had typed whenever its identity changed.
 */
export const EditorGroup = () => (
  <div {...scope} className={editorGroupStyles.container}>
    <Resizer orientation="horizontal" firstPane={<DocumentGroup />} secondPane={<ResponsePane />} />
  </div>
);
