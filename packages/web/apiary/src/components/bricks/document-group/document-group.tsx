import { useMemo, useState } from 'react';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { Button, Tabs } from '@graphql-hive/honeycomb-primitives';
import { useShortcut } from '../../../keyboard';
import { useShortcutKeys } from '../../../keyboard/shortcut-keys';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick } from '../../../state';
import { useApiaryStore } from '../../../state/apiary-store-context';
import { useInstanceAttr } from '../../../state/instance-id';
import { useCollections } from '../../../state/use-collections';
import { isUnsaved, type AppState } from '../../../store';
import { scope } from '../../../theme/scope';
import { DocumentPane, type DocumentPaneProps } from '../../panes/document-pane/document-pane';
import { EnvVariablesEditor } from '../env-variables-editor/env-variables-editor';
import { firstOperationName } from '../operations-list/document-operations';
import { OperationsList } from '../operations-list/operations-list';
import { Pane, PaneMessage } from '../pane/pane';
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

type TabEntry = {
  id: string;
  title?: string;
  savedIn?: string;
  /** The host's id for the operation it is saved as. */
  savedAs?: string;
  unsaved: boolean;
};

/**
 * What the tabs show of each open document. Read as one flat row of values, five a document, so
 * the group renders again when a name or an unsaved mark changes and not for every key typed.
 */
const useTabEntries = (canSave: boolean): TabEntry[] => {
  const flat = useStore(
    useApiaryStore(),
    useShallow((state: AppState) =>
      state.documents.flatMap(document => {
        // The entry of the document on screen is only refreshed when another takes its place.
        const live = document.id === state.activeDocumentId ? state : document;
        return [
          document.id,
          document.title ?? firstOperationName(live.query),
          live.savedCopy?.collectionId,
          live.savedCopy?.operationId,
          // Where nothing can be saved there is nothing to lose track of.
          canSave && isUnsaved(live),
        ];
      }),
    ),
  );
  return useMemo(() => {
    const entries: TabEntry[] = [];
    for (let at = 0; at < flat.length; at += 5) {
      entries.push({
        id: flat[at] as string,
        title: flat[at + 1] as string | undefined,
        savedIn: flat[at + 2] as string | undefined,
        savedAs: flat[at + 3] as string | undefined,
        unsaved: flat[at + 4] === true,
      });
    }
    return entries;
  }, [flat]);
};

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
  );

  const instanceAttr = useInstanceAttr();
  const [picking, setPicking] = useState(false);
  // Inline fields has no side panel, so the shortcut opens the picker in the strip.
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

  const entries = useTabEntries(save !== undefined);
  const titled = entries.map(entry => ({ ...entry, title: entry.title ?? labels.untitled }));

  return (
    <Pane {...instanceAttr} label={labels.region}>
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
          <DocumentPane {...pane} />
        )}
      </div>
    </Pane>
  );
};
