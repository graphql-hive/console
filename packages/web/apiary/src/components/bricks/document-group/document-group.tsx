import { useEffect, useState } from 'react';
import { Button, Tabs } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { isUnsaved } from '../../../store';
import { scope } from '../../../theme/scope';
import { DocumentPane, type DocumentPaneProps } from '../../panes/document-pane/document-pane';
import { useSaveDocument } from '../../panes/document-pane/save-control';
import { EnvVariablesEditor } from '../env-variables-editor/env-variables-editor';
import { firstOperationName } from '../operations-list/document-operations';
import { OperationsList } from '../operations-list/operations-list';
import { PreflightEditor } from '../preflight-editor/preflight-editor';
import type { DocumentGroupLabels } from './document-group.labels';
import { documentGroupStyles } from './document-group.css';

/**
 * The open documents as tabs, over the one on screen. A tab carries the name the user gave it by a
 * double click, else the name of the document's first operation, else "Untitled"; the operation the
 * caret is in never names it. Closing the last one leaves a short message with a way to start again.
 */
const ENVIRONMENT_TAB = 'apiary:env-variables';
const PREFLIGHT_TAB = 'apiary:preflight-script';

export type DocumentGroupProps = Pick<DocumentPaneProps, 'compose' | 'noSchema'> & {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<DocumentGroupLabels>;
};

export const DocumentGroup = ({ labels: own, ...pane }: DocumentGroupProps) => {
  const labels = useLabels('documentGroup', own);
  const { save } = useAppStore.use.data();
  const {
    documents,
    activeDocumentId: activeId,
    query: activeQuery,
    variables: activeVariables,
    savedCopy: activeSavedCopy,
    openDocument,
    selectDocument,
    closeDocument,
    renameDocument,
    environmentOpen,
    setEnvironmentOpen,
    preflightOpen,
    setPreflightOpen,
  } = useAppStore.pick(
    'documents',
    'activeDocumentId',
    'query',
    'variables',
    'savedCopy',
    'openDocument',
    'selectDocument',
    'closeDocument',
    'renameDocument',
    'environmentOpen',
    'setEnvironmentOpen',
    'preflightOpen',
    'setPreflightOpen',
  );
  const saveDocument = useSaveDocument(save);

  const instanceAttr = useInstanceAttr();
  const [picking, setPicking] = useState(false);

  // Env variables and the preflight script open as tabs after the documents. Opening one shows it;
  // picking a document goes back.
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
      title: document.title ?? firstOperationName(live.query) ?? labels.untitled,
      savedIn: live.savedCopy?.collectionId,
      // Where nothing can be saved there is nothing to lose track of.
      unsaved: save !== undefined && isUnsaved(live),
    };
  });

  return (
    <div {...instanceAttr} className={documentGroupStyles.container}>
      <Tabs
        variant="document"
        aria-label={labels.tabs}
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
            unsaved: unsaved ? { label: labels.unsaved } : undefined,
            close: {
              label: labels.close(title),
              onClick: () => closeDocument(id),
              confirm:
                unsaved && savedIn !== undefined
                  ? {
                      title: labels.closeConfirmTitle(title),
                      body: labels.closeConfirmBody,
                      cancel: labels.closeConfirmCancel,
                      discard: labels.closeConfirmDiscard,
                      save: {
                        label: labels.closeConfirmSave,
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
              label: labels.rename,
              value: title,
              onRename: (name: string) => renameDocument(id, name),
            },
          })),
          ...(environmentOpen
            ? [
                {
                  value: ENVIRONMENT_TAB,
                  label: labels.envVariables,
                  close: {
                    label: labels.closeEnvVariables,
                    onClick: () => setEnvironmentOpen(false),
                  },
                },
              ]
            : []),
          ...(preflightOpen
            ? [
                {
                  value: PREFLIGHT_TAB,
                  label: labels.preflight,
                  close: {
                    label: labels.closePreflight,
                    onClick: () => setPreflightOpen(false),
                  },
                },
              ]
            : []),
        ]}
        // Compose has no panel beside the document, so the way to another operation sits here.
        picker={
          pane.compose
            ? {
                label: labels.picker,
                open: picking,
                onOpenChange: setPicking,
                content: (
                  <div {...scope} className={documentGroupStyles.picker}>
                    <OperationsList floating onPick={() => setPicking(false)} />
                  </div>
                ),
              }
            : undefined
        }
        add={{ label: labels.newOperation, onClick: openDocument }}
        all={{
          label: labels.allOperations,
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
          <PreflightEditor />
        ) : activeId === undefined ? (
          <div className={documentGroupStyles.empty}>
            <div className={documentGroupStyles.emptyTitle}>{labels.emptyTitle}</div>
            <div className={documentGroupStyles.emptyBody}>{labels.emptyBody}</div>
            <Button variant="soft" size="sm" onClick={openDocument}>
              {labels.newOperation}
            </Button>
          </div>
        ) : (
          <DocumentPane {...pane} />
        )}
      </div>
    </div>
  );
};
