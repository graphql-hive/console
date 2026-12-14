import { Button, Tabs } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { DocumentPane, type DocumentPaneProps } from '../../panes/document-pane/document-pane';
import { firstOperationName } from '../operations-list/document-operations';
import { documentGroupStyles } from './document-group.css';

/**
 * The open documents as tabs, over the one on screen. A tab carries the name the user gave it by a
 * double click, else the name of the document's first operation, else "Untitled"; the operation the
 * caret is in never names it. Closing the last one leaves a short message with a way to start again.
 */
export type DocumentGroupProps = Pick<
  DocumentPaneProps,
  'compose' | 'fieldUsage' | 'noSchema' | 'save'
>;

export const DocumentGroup = (pane: DocumentGroupProps) => {
  const documents = useAppStore.use.documents();
  const activeId = useAppStore.use.activeDocumentId();
  const activeQuery = useAppStore.use.query();
  const openDocument = useAppStore.use.openDocument();
  const selectDocument = useAppStore.use.selectDocument();
  const closeDocument = useAppStore.use.closeDocument();
  const renameDocument = useAppStore.use.renameDocument();

  const instanceAttr = useInstanceAttr();

  // The entry of the document on screen is only refreshed when another takes its place.
  const titled = documents.map(document => ({
    id: document.id,
    title:
      document.title ??
      firstOperationName(document.id === activeId ? activeQuery : document.query) ??
      'Untitled',
  }));

  return (
    <div {...instanceAttr} className={documentGroupStyles.container}>
      <Tabs
        variant="document"
        aria-label="Open operations"
        value={activeId ?? null}
        onValueChange={value => selectDocument(String(value))}
        tabs={titled.map(({ id, title }) => ({
          value: id,
          label: title,
          close: { label: `Close ${title}`, onClick: () => closeDocument(id) },
          rename: {
            label: 'Tab name',
            value: title,
            onRename: name => renameDocument(id, name),
          },
        }))}
        add={{ label: 'New operation', onClick: openDocument }}
        all={{
          label: 'All operations',
          items: titled.map(({ id, title }) => ({
            label: title,
            selected: id === activeId,
            onSelect: () => selectDocument(id),
          })),
        }}
      />
      <div className={documentGroupStyles.pane}>
        {activeId === undefined ? (
          <div className={documentGroupStyles.empty}>
            <div className={documentGroupStyles.emptyTitle}>No operation open</div>
            <div className={documentGroupStyles.emptyBody}>Start a new one.</div>
            <Button variant="soft" size="sm" onClick={openDocument}>
              New operation
            </Button>
          </div>
        ) : (
          <DocumentPane {...pane} />
        )}
      </div>
    </div>
  );
};
