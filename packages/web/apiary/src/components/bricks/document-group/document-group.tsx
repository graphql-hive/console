import { useEffect, useState } from 'react';
import { Button, Tabs } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { scope } from '../../../theme/scope';
import { DocumentPane, type DocumentPaneProps } from '../../panes/document-pane/document-pane';
import { EnvVariablesEditor } from '../env-variables-editor/env-variables-editor';
import { firstOperationName } from '../operations-list/document-operations';
import { OperationsList } from '../operations-list/operations-list';
import { documentGroupStyles } from './document-group.css';

/**
 * The open documents as tabs, over the one on screen. A tab carries the name the user gave it by a
 * double click, else the name of the document's first operation, else "Untitled"; the operation the
 * caret is in never names it. Closing the last one leaves a short message with a way to start again.
 */
const ENVIRONMENT_TAB = 'apiary:env-variables';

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
  const [picking, setPicking] = useState(false);

  // Env variables open as one more tab. Opening them shows them; picking a document goes back.
  const environmentOpen = useAppStore.use.environmentOpen();
  const setEnvironmentOpen = useAppStore.use.setEnvironmentOpen();
  const [onEnvironment, setOnEnvironment] = useState(environmentOpen);
  useEffect(() => setOnEnvironment(environmentOpen), [environmentOpen]);
  const showEnvironment = environmentOpen && onEnvironment;

  // The entry of the document on screen is only refreshed when another takes its place.
  const titled = documents.map(document => ({
    id: document.id,
    title:
      document.title ??
      firstOperationName(document.id === activeId ? activeQuery : document.query) ??
      'Untitled',
  }));

  const active = titled.find(document => document.id === activeId);
  const collection = pane.save?.collections.find(entry => entry.id === pane.save?.savedIn)?.name;

  return (
    <div {...instanceAttr} className={documentGroupStyles.container}>
      <Tabs
        variant="document"
        aria-label="Open operations"
        value={showEnvironment ? ENVIRONMENT_TAB : (activeId ?? null)}
        onValueChange={value => {
          setOnEnvironment(value === ENVIRONMENT_TAB);
          if (value !== ENVIRONMENT_TAB) selectDocument(String(value));
        }}
        tabs={[
          ...titled.map(({ id, title }) => ({
            value: id,
            label: title,
            close: { label: `Close ${title}`, onClick: () => closeDocument(id) },
            rename: {
              label: 'Tab name',
              value: title,
              onRename: (name: string) => renameDocument(id, name),
            },
          })),
          ...(environmentOpen
            ? [
                {
                  value: ENVIRONMENT_TAB,
                  label: 'Env variables',
                  close: {
                    label: 'Close Env variables',
                    onClick: () => setEnvironmentOpen(false),
                  },
                },
              ]
            : []),
        ]}
        // Compose has no panel beside the document, so the way to another operation sits here.
        picker={
          pane.compose && active
            ? {
                label: 'Find an operation',
                title: active.title,
                detail: collection ? `in ${collection}` : undefined,
                open: picking,
                onOpenChange: setPicking,
                content: (
                  <div {...scope} className={documentGroupStyles.picker}>
                    <OperationsList onPick={() => setPicking(false)} />
                  </div>
                ),
              }
            : undefined
        }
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
        {showEnvironment ? (
          <EnvVariablesEditor />
        ) : activeId === undefined ? (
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
