import { useState } from 'react';
import { Button, Tabs } from '@graphql-hive/honeycomb-primitives';
import { useShortcut } from '../../../keyboard';
import { useShortcutKeys } from '../../../keyboard/shortcut-keys';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { useCollections } from '../../../state/use-collections';
import { scope } from '../../../theme/scope';
import { DocumentPane, type DocumentPaneProps } from '../../panes/document-pane/document-pane';
import { EnvVariablesEditor } from '../env-variables-editor/env-variables-editor';
import { OperationsList } from '../operations-list/operations-list';
import { Pane, PaneMessage } from '../pane/pane';
import { PreflightEditor } from '../preflight-editor/preflight-editor';
import type { DocumentGroupLabels } from './document-group.labels';
import { useOpenDocumentEntries } from './use-open-document-entries';
import { documentGroupStyles } from './document-group.css';

/**
 * The open documents over the one on screen: as tabs, or with no strip at all when Lab settings
 * say List, where a chip in the document's controls opens them as a list. A tab carries the name the user gave it by a
 * double click, else the name of the document's first operation, else "Untitled"; the operation the
 * caret is in never names it. Closing the last one leaves a short message with a way to start again.
 */
const ENVIRONMENT_TAB = 'apiary:env-variables';
const PREFLIGHT_TAB = 'apiary:preflight-script';

export type DocumentGroupProps = Pick<DocumentPaneProps, 'compose' | 'noSchema' | 'sections'> & {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<DocumentGroupLabels>;
};

export const DocumentGroup = ({ labels: own, ...pane }: DocumentGroupProps) => {
  const labels = useLabels('documentGroup', own);
  const { save, renameOperation } = useCollections();
  const {
    activeDocumentId: activeId,
    openDocument,
    selectDocument,
    closeDocument,
    renameDocument,
    extraTab,
    setExtraTab,
    environmentOpen,
    setEnvironmentOpen,
    preflightOpen,
    setPreflightOpen,
    setPanelTab,
    openDocuments,
  } = useAppPick(
    'activeDocumentId',
    'openDocument',
    'selectDocument',
    'closeDocument',
    'renameDocument',
    'extraTab',
    'setExtraTab',
    'environmentOpen',
    'setEnvironmentOpen',
    'preflightOpen',
    'setPreflightOpen',
    'setPanelTab',
    'openDocuments',
  );
  const listed = openDocuments === 'list';

  const instanceAttr = useInstanceAttr();
  const [picking, setPicking] = useState(false);
  // Inline fields has no side panel, so the shortcut opens the picker in the strip or the chip.
  useShortcut('lab.open-operation', () =>
    pane.compose ? setPicking(true) : setPanelTab('operations'),
  );
  const openKeys = useShortcutKeys('lab.open-operation');

  // Env variables and the preflight script open as tabs after the documents. Opening one shows it;
  // picking a document goes back.
  const shown =
    extraTab === 'environment' && environmentOpen
      ? ENVIRONMENT_TAB
      : extraTab === 'preflight' && preflightOpen
        ? PREFLIGHT_TAB
        : undefined;

  const entries = useOpenDocumentEntries(save !== undefined);
  const titled = entries.map(entry => ({ ...entry, title: entry.title ?? labels.untitled }));

  return (
    <Pane {...instanceAttr} label={labels.region}>
      {/* Env variables and the preflight script are still tabs, so the strip stays for them. */}
      {listed && !environmentOpen && !preflightOpen ? null : (
        <Tabs
          variant="document"
          aria-label={labels.tabs}
          value={shown ?? activeId ?? null}
          onValueChange={value => {
            const tab = String(value);
            if (tab === ENVIRONMENT_TAB) setExtraTab('environment');
            else if (tab === PREFLIGHT_TAB) setExtraTab('preflight');
            else selectDocument(tab);
          }}
          tabs={[
            ...titled.map(({ id, title, savedIn, savedAs, unsaved }) => ({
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
                            void save?.(id, { name: title, collectionId: savedIn }).then(saved => {
                              if (saved) closeDocument(id);
                            });
                          },
                        },
                      }
                    : undefined,
              },
              rename: {
                label: labels.rename,
                value: title,
                // A saved document's name is the operation's name, so the host renames that too.
                onRename: (name: string) =>
                  renameOperation && savedIn !== undefined && savedAs !== undefined && name.trim()
                    ? void renameOperation(
                        { collectionId: savedIn, operationId: savedAs },
                        name.trim(),
                      )
                    : renameDocument(id, name),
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
          // Inline fields has no panel beside the document, so the way to another operation sits here.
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
      )}
      <div className={documentGroupStyles.pane}>
        {shown === ENVIRONMENT_TAB ? (
          <EnvVariablesEditor />
        ) : shown === PREFLIGHT_TAB ? (
          <PreflightEditor />
        ) : activeId === undefined ? (
          <PaneMessage
            title={labels.emptyTitle}
            body={labels.emptyBody(openKeys.join(openKeys[0]?.length === 1 ? '' : '+'))}
            action={
              <Button variant="soft" size="sm" onClick={openDocument}>
                {labels.newOperation}
              </Button>
            }
          />
        ) : (
          <DocumentPane
            {...pane}
            documents={listed ? { open: picking, onOpenChange: setPicking } : undefined}
          />
        )}
      </div>
    </Pane>
  );
};
