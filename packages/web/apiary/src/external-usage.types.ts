// What a host writes against the two entry points, checked by typecheck and never run. A type that
// stops being exported, or a provider group that loses a key, fails here.
import type { LabProps } from './components';
import type {
  ApiaryData,
  ApiaryDefaults,
  ApiaryOnChange,
  ApiaryProviderProps,
  ApiarySettings,
  ApiarySetup,
  HeaderPair,
  RecentRun,
  SavedDocuments,
  SavedHeaders,
  Transport,
  TransportFactory,
} from './state';

const pair: HeaderPair = { name: 'authorization', value: 'Bearer {{token}}', enabled: true };
const headers: SavedHeaders = { custom: [pair], providedOff: ['x-debug'] };
const documents: SavedDocuments = {
  documents: [{ id: 'a', query: '{ a }', variables: '', headers: [pair], extensions: '' }],
  activeDocumentId: 'a',
};
const runs: RecentRun[] = [{ at: 0, query: '{ a }', variables: '', failed: false }];
const settings: Partial<ApiarySettings> = { timeoutSeconds: 30, showFieldTypes: true };

const transport: Transport = { async *execute() {} };
const factory: TransportFactory = () => transport;

const defaults: ApiaryDefaults = {
  ...documents,
  recentRuns: runs,
  environment: 'token=abc',
  headers,
  preflightScript: '',
  preflightEnabled: false,
  preflightApprovedScript: '',
  settings,
  view: 'inline',
  panelTab: 'builder',
};

const onChange: Required<ApiaryOnChange> = {
  documents: (saved: SavedDocuments) => void saved,
  recentRuns: (saved: RecentRun[]) => void saved,
  environment: (saved: string) => void saved,
  headers: (saved: SavedHeaders) => void saved,
  preflightScript: (saved: string) => void saved,
  preflightEnabled: (saved: boolean) => void saved,
  preflightApprovedScript: (saved: string | undefined) => void saved,
  settings: (saved: ApiarySettings) => void saved,
};

const data: ApiaryData = {
  collections: {
    list: [{ id: 'c', name: 'Saved', operations: [{ id: 'o', name: 'A', query: '{ a }' }] }],
    note: 'Shared with the team',
    onSave: async () => ({ operationId: 'o' }),
    onCreate: name => ({ id: name }),
    onRename: () => undefined,
    onDelete: async () => undefined,
    onRenameOperation: ({ collectionId, operationId }, name) =>
      void [collectionId, operationId, name],
    onDeleteOperation: () => undefined,
  },
  permissions: { readOnly: true },
};
const setup: ApiarySetup = { autoConnect: false, transport: factory };

export const provider: ApiaryProviderProps = {
  children: null,
  connection: { endpoint: 'https://api.example.com/graphql', headers: { 'x-client': 'docs' } },
  defaults,
  onChange,
  data,
  setup,
  labels: { documentPane: { run: 'Send' } },
  notify: () => undefined,
};

export const lab: LabProps = { mode: true };
