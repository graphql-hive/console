import { useEffect, useState } from 'react';
import { Button, Tabs } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { isUnsaved } from '../../../store';
import { scope } from '../../../theme/scope';
import { DocumentPane, type DocumentPaneProps } from '../../panes/document-pane/document-pane';
import { useSaveDocument } from '../../panes/document-pane/save-control';
import { EnvVariablesEditor } from '../env-variables-editor/env-variables-editor';
import { firstOperationName } from '../operations-list/document-operations';
import { OperationsList, type OperationsListProps } from '../operations-list/operations-list';
import { PreflightEditor, type PreflightEditorProps } from '../preflight-editor/preflight-editor';
import { documentGroupStyles } from './document-group.css';

/**
 * The open documents as tabs, over the one on screen. A tab carries the name the user gave it by a
 * double click, else the name of the document's first operation, else "Untitled"; the operation the
 * caret is in never names it. Closing the last one leaves a short message with a way to start again.
 */
const ENVIRONMENT_TAB = 'apiary:env-variables';
const PREFLIGHT_TAB = 'apiary:preflight-script';

export type DocumentGroupProps = Pick<
  DocumentPaneProps,
  'compose' | 'fieldUsage' | 'noSchema' | 'save' | 'note'
> & {
  /** How the preflight script is shown when it is open as a tab. */
  preflight?: PreflightEditorProps;
  /** Compose: the collections the operation picker lists. */
  operations?: Pick<OperationsListProps, 'collections' | 'collectionsReadOnly'>;
};

export const DocumentGroup = ({ preflight, operations, ...pane }: DocumentGroupProps) => {
  const documents = useAppStore.use.documents();
  const activeId = useAppStore.use.activeDocumentId();
  const activeQuery = useAppStore.use.query();
  const activeVariables = useAppStore.use.variables();
  const activeSavedCopy = useAppStore.use.savedCopy();
  const saveDocument = useSaveDocument(pane.save);
  const openDocument = useAppStore.use.openDocument();
  const selectDocument = useAppStore.use.selectDocument();
  const closeDocument = useAppStore.use.closeDocument();
  const renameDocument = useAppStore.use.renameDocument();

  const instanceAttr = useInstanceAttr();
  const [picking, setPicking] = useState(false);

  // Env variables and the preflight script open as tabs after the documents. Opening one shows it;
  // picking a document goes back.
  const environmentOpen = useAppStore.use.environmentOpen();
  const setEnvironmentOpen = useAppStore.use.setEnvironmentOpen();
  const preflightOpen = useAppStore.use.preflightOpen();
  const setPreflightOpen = useAppStore.use.setPreflightOpen();
  const [extra, setExtra] = useState<string | undefined>(
    preflightOpen ? PREFLIGHT_TAB : environmentOpen ? ENVIRONMENT_TAB : undefined,
  );
  useEffect(() => {
    if (environmentOpen) setExtra(ENVIRONMENT_TAB);
  }, [environmentOpen]);
  useEffect(() => {
    if (preflightOpen) setExtra(PREFLIGHT_TAB);
  }, [preflightOpen]);
  const shown =
    (extra === ENVIRONMENT_TAB && environmentOpen) || (extra === PREFLIGHT_TAB && preflightOpen)
      ? extra
      : undefined;

  // The entry of the document on screen is only refreshed when another takes its place.
  const titled = documents.map(document => {
    const live =
      document.id === activeId
        ? { query: activeQuery, variables: activeVariables, savedCopy: activeSavedCopy }
        : document;
    return {
      id: document.id,
      title: document.title ?? firstOperationName(live.query) ?? 'Untitled',
      savedIn: live.savedCopy?.collectionId,
      // Where nothing can be saved there is nothing to lose track of.
      unsaved: pane.save !== undefined && isUnsaved(live),
    };
  });

  const active = titled.find(document => document.id === activeId);
  const collection = pane.save?.collections.find(entry => entry.id === active?.savedIn)?.name;

  return (
    <div {...instanceAttr} className={documentGroupStyles.container}>
      <Tabs
        variant="document"
        aria-label="Open operations"
        value={shown ?? activeId ?? null}
        onValueChange={value => {
          const tab = String(value);
          const isExtra = tab === ENVIRONMENT_TAB || tab === PREFLIGHT_TAB;
          setExtra(isExtra ? tab : undefined);
          if (!isExtra) selectDocument(tab);
        }}
        tabs={[
          ...titled.map(({ id, title, savedIn, unsaved }) => ({
            value: id,
            label: title,
            unsaved: unsaved ? { label: 'Unsaved changes' } : undefined,
            close: {
              label: `Close ${title}`,
              onClick: () => closeDocument(id),
              confirm:
                unsaved && savedIn !== undefined
                  ? {
                      title: `${title} has unsaved changes`,
                      body: 'Closing the tab loses them unless you save first.',
                      cancel: 'Cancel',
                      discard: 'Discard',
                      save: {
                        label: 'Save and close',
                        onClick: () => {
                          void saveDocument(id, { name: title, collectionId: savedIn }).then(
                            saved => {
                              if (saved) closeDocument(id);
                            },
                          );
                        },
                      },
                    }
                  : undefined,
            },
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
          ...(preflightOpen
            ? [
                {
                  value: PREFLIGHT_TAB,
                  label: 'Preflight script',
                  close: {
                    label: 'Close Preflight script',
                    onClick: () => setPreflightOpen(false),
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
                    <OperationsList {...operations} onPick={() => setPicking(false)} />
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
        {shown === ENVIRONMENT_TAB ? (
          <EnvVariablesEditor />
        ) : shown === PREFLIGHT_TAB ? (
          <PreflightEditor {...preflight} />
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
