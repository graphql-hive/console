import type { LinkAction } from '@graphql-hive/honeycomb-primitives';
import type { OperationCollection } from '../../../components/bricks/operations-list/operations-list';
import type { SdlAnnotation, SdlTag } from '../../../components/bricks/sdl-shared/line-state';
import type { ApiaryLabels, ApiaryLabelsOverride } from '../../../labels/labels';
import type { HeaderPair } from '../execution/types';

/**
 * What a host callback hands back: nothing, or a promise Apiary waits for. A promise that rejects
 * shows a toast and changes nothing.
 */
export type HostAnswer<T = void> = void | Promise<void | T>;

/** One operation the host keeps, by where it is. */
export type SavedOperationRef = { collectionId: string; operationId: string };

/**
 * The host keeps the collections; Apiary shows them and asks the host to change them. Each `on*`
 * callback offers its action: leave one out and the action is not there. Apiary keeps no copy of
 * the list, so after a change the host passes the new `list`.
 */
export type ApiaryCollections = {
  /** Each collection with its operations. An empty list is a host that has none yet. */
  list: readonly OperationCollection[];
  /** A line under the collection when saving, such as who can see it. */
  note?: string;
  /**
   * Adds Save. `operationId` is set when the save goes over an operation the host already keeps.
   * The document stays unsaved until the promise resolves, which may carry the id the host gave a
   * new operation.
   */
  onSave?: (save: {
    name: string;
    collectionId: string;
    operationId?: string;
    query: string;
    variables: string;
    headers: HeaderPair[];
    extensions: string;
  }) => HostAnswer<{ operationId?: string }>;
  /** Adds New collection where a document is saved. Answers with the new collection's id. */
  onCreate?: (name: string) => { id: string } | Promise<{ id: string }>;
  /** Adds Rename to the menu at the end of a collection's heading. */
  onRename?: (collectionId: string, name: string) => HostAnswer;
  /**
   * Adds Delete to that menu, after a confirm that counts the operations going with it. Documents
   * saved in the collection stay open, saved nowhere.
   */
  onDelete?: (collectionId: string) => HostAnswer;
  /** Called when the tab of a document saved in a collection is renamed. */
  onRenameOperation?: (operation: SavedOperationRef, name: string) => HostAnswer;
  /** Adds Delete to a saved document's More menu. The document stays open, saved nowhere. */
  onDeleteOperation?: (operation: SavedOperationRef) => HostAnswer;
};

/**
 * What the host knows about the API being worked on, for any brick to show. Apiary never changes
 * it; the provider follows the host's prop as it changes.
 */
export type ApiaryData = {
  /**
   * What the host says about each field, by schema coordinate such as `Product.brand`: request
   * counts, an owner, a cost. Shown at the end of the field's row in the Schema tab and in Inline fields.
   */
  annotations?: ReadonlyMap<string, SdlAnnotation>;
  /** A short label before a field's annotation. */
  tags?: ReadonlyMap<string, SdlTag>;
  /**
   * The host's saved operations and what a person may do with them. Leave it out for a host that
   * keeps none.
   */
  collections?: ApiaryCollections;
  /** The host keeps a preflight script. Without it Lab has no way into one. */
  preflight?: {
    /** Who else can read the script and runs it, such as the name of the target. */
    sharedWith?: string;
    /** Makes the script read-only, and says why in a line over it. */
    readOnly?: string;
    /**
     * The script runs only once the person has read and approved its text, and is asked again
     * when the text changes. For a script that people other than its reader can write.
     */
    requireApproval?: boolean;
  };
  /**
   * The gateway can send its query plan with the response, so the response gets a Query plan tab.
   * `help` is where to read how to turn that on.
   */
  queryPlan?: { help?: LinkAction };
  /** Where to read how to let the browser reach the endpoint, offered when a run gets no answer. */
  cors?: { help?: LinkAction };
  /** What the person using Apiary may not do here. */
  permissions?: {
    /** Fields cannot be added to the document from the schema panels. */
    readOnly?: boolean;
    /** Says at the foot of the operations list that collections cannot be changed. */
    collectionsReadOnly?: boolean;
    /** There is no endpoint to send to, so Live is off and runs are answered with made-up data. */
    liveDisabled?: boolean;
    /** A line under the document's controls, such as why this role cannot save. */
    note?: string;
  };
};

export type DataSlice = {
  data: ApiaryData;
  setData: (data: ApiaryData) => void;
  /** Everything Apiary says: the defaults with the host's strings over them. */
  labels: ApiaryLabels;
  /** Replaces the host's strings. Every string the override leaves out keeps its default. */
  setLabels: (override: ApiaryLabelsOverride | undefined) => void;
};
