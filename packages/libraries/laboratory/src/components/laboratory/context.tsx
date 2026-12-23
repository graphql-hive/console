import { createContext, useContext, type ReactNode } from 'react';
import { IntrospectionQuery } from 'graphql';
import {
  type LaboratoryCollection,
  type LaboratoryCollectionOperation,
  type LaboratoryCollectionsActions,
  type LaboratoryCollectionsState,
} from '../../lib/collections';
import type { LaboratoryDocsActions, LaboratoryDocsState } from '../../lib/docs';
import { type LaboratoryEndpointActions, type LaboratoryEndpointState } from '../../lib/endpoint';
import type { LaboratoryEnv, LaboratoryEnvActions, LaboratoryEnvState } from '../../lib/env';
import type {
  LaboratoryHistory,
  LaboratoryHistoryActions,
  LaboratoryHistoryState,
} from '../../lib/history';
import {
  type LaboratoryOperation,
  type LaboratoryOperationsActions,
  type LaboratoryOperationsState,
} from '../../lib/operations';
import {
  LaboratoryPlugin,
  LaboratoryPluginsActions,
  LaboratoryPluginsState,
} from '../../lib/plugins';
import type {
  LaboratoryPreflight,
  LaboratoryPreflightActions,
  LaboratoryPreflightPromptRequest,
  LaboratoryPreflightState,
} from '../../lib/preflight';
import type {
  LaboratorySettings,
  LaboratorySettingsActions,
  LaboratorySettingsState,
} from '../../lib/settings';
import type { LaboratoryTab, LaboratoryTabsActions, LaboratoryTabsState } from '../../lib/tabs';
import type { LaboratoryTest, LaboratoryTestActions, LaboratoryTestState } from '../../lib/tests';

type LaboratoryContextState = LaboratoryCollectionsState &
  LaboratoryEndpointState &
  LaboratoryOperationsState &
  LaboratoryHistoryState &
  LaboratoryTabsState &
  LaboratoryPreflightState &
  LaboratoryEnvState &
  LaboratorySettingsState &
  LaboratoryPluginsState &
  LaboratoryDocsState &
  LaboratoryTestState & {
    isFullScreen?: boolean;
    enableFullScreen?: boolean;
    enableDocs?: boolean;
    preflightNotice?: ReactNode;
    theme?: 'light' | 'dark';
  };
type LaboratoryContextActions = LaboratoryCollectionsActions &
  LaboratoryEndpointActions &
  LaboratoryOperationsActions &
  LaboratoryHistoryActions &
  LaboratoryTabsActions &
  LaboratoryPreflightActions &
  LaboratoryEnvActions &
  LaboratorySettingsActions &
  LaboratoryPluginsActions &
  LaboratoryDocsActions &
  LaboratoryTestActions & {
    openAddCollectionDialog?: () => void;
    openUpdateEndpointDialog?: () => void;
    openAddTestDialog?: () => void;
    openPreflightPromptModal?: (request: LaboratoryPreflightPromptRequest) => void;
    goToFullScreen?: () => void;
    exitFullScreen?: () => void;
    checkPermissions?: (
      permission: `${keyof LaboratoryPermissions & string}:${keyof LaboratoryPermission & string}`,
    ) => boolean;
  };

type LaboratoryContext = LaboratoryContextState &
  LaboratoryContextActions & {
    container: HTMLDivElement | null;
  };

const LaboratoryContext = createContext<LaboratoryContext>({} as LaboratoryContext);

export const useLaboratory = () => {
  return useContext(LaboratoryContext);
};

export interface LaboratoryPermission {
  read?: boolean;
  create?: boolean;
  update?: boolean;
  delete?: boolean;
}

export interface LaboratoryPermissions {
  preflight?: Partial<LaboratoryPermission>;
  collections?: Partial<LaboratoryPermission>;
  collectionsOperations?: Partial<LaboratoryPermission>;
}

export interface LaboratoryApi {
  theme?: 'light' | 'dark';
  defaultEndpoint?: string | null;
  onEndpointChange?: (endpoint: string | null) => void;
  defaultSchemaIntrospection?: IntrospectionQuery | null;
  defaultCollections?: LaboratoryCollection[];
  onCollectionsChange?: (collections: LaboratoryCollection[]) => void;
  onCollectionCreate?: (collection: LaboratoryCollection) => void;
  onCollectionUpdate?: (collection: LaboratoryCollection) => void;
  onCollectionDelete?: (collection: LaboratoryCollection) => void;
  onCollectionOperationCreate?: (
    collection: LaboratoryCollection,
    operation: LaboratoryCollectionOperation,
  ) => void;
  onCollectionOperationUpdate?: (
    collection: LaboratoryCollection,
    operation: LaboratoryCollectionOperation,
  ) => void;
  onCollectionOperationDelete?: (
    collection: LaboratoryCollection,
    operation: LaboratoryCollectionOperation,
  ) => void;
  defaultOperations?: LaboratoryOperation[];
  defaultActiveOperationId?: string;
  onOperationsChange?: (operations: LaboratoryOperation[]) => void;
  onActiveOperationIdChange?: (operationId: string) => void;
  onOperationCreate?: (operation: LaboratoryOperation) => void;
  onOperationUpdate?: (operation: LaboratoryOperation) => void;
  onOperationDelete?: (operation: LaboratoryOperation) => void;
  defaultHistory?: LaboratoryHistory[];
  onHistoryChange?: (history: LaboratoryHistory[]) => void;
  onHistoryCreate?: (history: LaboratoryHistory) => void;
  onHistoryUpdate?: (history: LaboratoryHistory) => void;
  onHistoryDelete?: (history: LaboratoryHistory) => void;
  openAddCollectionDialog?: () => void;
  openUpdateEndpointDialog?: () => void;
  openAddTestDialog?: () => void;
  openPreflightPromptModal?: (request: LaboratoryPreflightPromptRequest) => void;
  isFullScreen?: boolean;
  /** Show the full screen control. Off for hosts that already fill the viewport. */
  enableFullScreen?: boolean;
  /**
   * Show the schema documentation pane. Off unless explicitly enabled. Also decides
   * whether introspection asks for descriptions, so a host passing
   * `defaultSchemaIntrospection` must build that with descriptions itself.
   */
  enableDocs?: boolean;
  /** Appended to the preflight warning. For hosts that share scripts between people. */
  preflightNotice?: ReactNode;
  goToFullScreen?: () => void;
  exitFullScreen?: () => void;
  defaultPreflight?: LaboratoryPreflight | null;
  onPreflightChange?: (preflight: LaboratoryPreflight | null) => void;
  requirePreflightApproval?: boolean;
  defaultTabs?: LaboratoryTab[];
  onTabsChange?: (tabs: LaboratoryTab[]) => void;
  defaultActiveTabId?: string | null;
  onActiveTabIdChange?: (tabId: string | null) => void;
  defaultEnv?: LaboratoryEnv | null;
  onEnvChange?: (env: LaboratoryEnv | null) => void;
  defaultSettings?: LaboratorySettings | null;
  onSettingsChange?: (settings: LaboratorySettings | null) => void;
  defaultTests?: LaboratoryTest[];
  onTestsChange?: (tests: LaboratoryTest[]) => void;
  permissions?: LaboratoryPermissions;
  checkPermissions?: (
    permission: `${keyof LaboratoryPermissions & string}:${keyof LaboratoryPermission & string}`,
  ) => boolean;
  plugins?: LaboratoryPlugin<Record<string, any>>[];
  defaultPluginsState?: Record<string, any>;
  onPluginsStateChange?: (state: Record<string, any>) => void;
}

export type LaboratoryContextProps = LaboratoryContextState &
  LaboratoryContextActions &
  LaboratoryApi & {
    container: HTMLDivElement | null;
  };

export const LaboratoryProvider = (props: React.PropsWithChildren<LaboratoryContextProps>) => {
  return (
    <LaboratoryContext.Provider
      value={{
        ...props,
      }}
    >
      {props.children}
    </LaboratoryContext.Provider>
  );
};
