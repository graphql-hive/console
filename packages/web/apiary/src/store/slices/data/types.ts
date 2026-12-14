import type { LinkAction } from '@graphql-hive/honeycomb-primitives';
import type { OperationCollection } from '../../../components/bricks/operations-list/operations-list';
import type { SdlAnnotation, SdlTag } from '../../../components/bricks/sdl-shared/line-state';
import type { DocumentSave } from '../../../components/panes/document-pane/save-control';
import type { ApiaryLabels, ApiaryLabelsOverride } from '../../../labels/labels';

/**
 * What the host knows about the API being worked on, for any brick to show. Apiary never changes
 * it; the provider follows the host's prop as it changes.
 */
export type ApiaryData = {
  /**
   * What the host says about each field, by schema coordinate such as `Product.brand`: request
   * counts, an owner, a cost. Shown at the end of the field's row in Browse and Compose.
   */
  annotations?: ReadonlyMap<string, SdlAnnotation>;
  /** A short label before a field's annotation. */
  tags?: ReadonlyMap<string, SdlTag>;
  /**
   * The host's saved operations, each a group under the open document's operations. Leave it out
   * for a host that has none; pass an empty list for one that has none yet.
   */
  collections?: readonly OperationCollection[];
  /** Adds Save before Run. Leave it out where documents cannot be saved. */
  save?: DocumentSave;
  /** The host keeps a preflight script. Without it Lab has no way into one. */
  preflight?: {
    /** Who else can read the script and runs it, such as the name of the target. */
    sharedWith?: string;
    /** Makes the script read-only, and says why in a line over it. */
    readOnly?: string;
    /** Called with the script on every edit, for the host to save. */
    onChange?: (script: string) => void;
  };
  /**
   * The gateway can send its query plan with the response, so the response gets a Query plan tab.
   * `help` is where to read how to turn that on.
   */
  queryPlan?: { help?: LinkAction };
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
