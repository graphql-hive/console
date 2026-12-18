import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlignLeftIcon,
  BookmarkIcon,
  CircleCheckIcon,
  CircleXIcon,
  ClockIcon,
  FileTextIcon,
  HistoryIcon,
  MoreHorizontalIcon,
  NetworkIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  PlayIcon,
  PowerIcon,
  PowerOffIcon,
  SquarePenIcon,
  SquareTerminal,
} from 'lucide-react';
import { compressToEncodedURIComponent } from 'lz-string';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { toast } from 'sonner';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { buildCurlCommand } from '@/lib/curl';
import { parseQueryPlan } from '@/lib/query-plan/parse';
import { DropdownMenuTrigger } from '@radix-ui/react-dropdown-menu';
import { useForm } from '@tanstack/react-form';
import type {
  LaboratoryHistory,
  LaboratoryHistoryRequest,
  LaboratoryHistorySubscription,
} from '../../lib/history';
import type { LaboratoryOperation } from '../../lib/operations';
import { FetchPlanTree } from '../../lib/query-plan/fetch-plan';
import { FetchPlanText } from '../../lib/query-plan/fetch-plan-text';
import { QueryPlanTree, renderQueryPlan } from '../../lib/query-plan/utils';
import { cn, formatBytes } from '../../lib/utils';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem } from '../ui/dropdown-menu';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '../ui/empty';
import { Field, FieldError, FieldGroup, FieldLabel } from '../ui/field';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '../ui/resizable';
import { ScrollArea, ScrollBar } from '../ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Spinner } from '../ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Toggle } from '../ui/toggle';
import { ToggleGroup, ToggleGroupItem } from '../ui/toggle-group';
import { Builder } from './builder';
import { useLaboratory } from './context';
import { Editor } from './editor';

const variablesUri = monaco.Uri.file('variables.json');

const Variables = (props: { operation?: LaboratoryOperation | null; isReadOnly?: boolean }) => {
  const { activeOperation, updateActiveOperation } = useLaboratory();

  const operation = useMemo(() => {
    return props.operation ?? activeOperation ?? null;
  }, [props.operation, activeOperation]);

  return (
    <Editor
      uri={variablesUri}
      value={operation?.variables ?? ''}
      language="json"
      onChange={value => {
        updateActiveOperation({
          variables: value ?? '',
        });
      }}
      options={{
        readOnly: props.isReadOnly,
      }}
    />
  );
};

const Headers = (props: { operation?: LaboratoryOperation | null; isReadOnly?: boolean }) => {
  const { activeOperation, updateActiveOperation } = useLaboratory();

  const operation = useMemo(() => {
    return props.operation ?? activeOperation ?? null;
  }, [props.operation, activeOperation]);

  return (
    <Editor
      uri={monaco.Uri.file('headers.json')}
      value={operation?.headers ?? ''}
      language="json"
      onChange={value => {
        updateActiveOperation({
          headers: value ?? '',
        });
      }}
      options={{
        readOnly: props.isReadOnly,
      }}
    />
  );
};

const Extensions = (props: { operation?: LaboratoryOperation | null; isReadOnly?: boolean }) => {
  const { activeOperation, updateActiveOperation } = useLaboratory();

  const operation = useMemo(() => {
    return props.operation ?? activeOperation ?? null;
  }, [props.operation, activeOperation]);

  return (
    <Editor
      uri={monaco.Uri.file('extensions.json')}
      value={operation?.extensions ?? ''}
      language="json"
      onChange={value => {
        updateActiveOperation({
          extensions: value ?? '',
        });
      }}
      options={{
        readOnly: props.isReadOnly,
      }}
    />
  );
};

export const ResponseBody = ({ historyItem }: { historyItem?: LaboratoryHistory | null }) => {
  return (
    <Editor
      value={JSON.stringify(
        JSON.parse((historyItem as LaboratoryHistoryRequest)?.response ?? '{}'),
        null,
        2,
      )}
      defaultLanguage="json"
      theme="hive-laboratory"
      options={{
        readOnly: true,
      }}
    />
  );
};

export const ResponseHeaders = ({ historyItem }: { historyItem?: LaboratoryHistory | null }) => {
  return (
    <Editor
      value={JSON.stringify(
        JSON.parse((historyItem as LaboratoryHistoryRequest)?.headers ?? '{}'),
        null,
        2,
      )}
      defaultLanguage="json"
      theme="hive-laboratory"
    />
  );
};

export const ResponsePreflight = ({ historyItem }: { historyItem?: LaboratoryHistory | null }) => {
  return (
    <ScrollArea className="h-full">
      <div className="flex flex-col gap-1.5 p-3 whitespace-pre-wrap">
        {historyItem?.preflightLogs?.map((log, i) => (
          <div className="gap-2 font-mono" key={i}>
            <span className="text-xs text-muted-foreground">{log.createdAt}</span>{' '}
            <span
              className={cn('text-xs font-medium', {
                'text-blue-400': log.level === 'info',
                'text-green-400': log.level === 'log',
                'text-yellow-400': log.level === 'warn',
                'text-red-400': log.level === 'error',
                'text-gray-400': log.level === 'system',
              })}
            >
              {log.level.toUpperCase()}
            </span>{' '}
            <span className="text-xs">{log.message.join(' ')}</span>
          </div>
        ))}
      </div>
      <ScrollBar />
    </ScrollArea>
  );
};
export const ResponseQueryPlan = ({ historyItem }: { historyItem?: LaboratoryHistory | null }) => {
  const [mode, setMode] = useState<'text' | 'visual'>('text');

  const queryPlan = useMemo(
    () => parseQueryPlan((historyItem as LaboratoryHistoryRequest)?.response),
    [historyItem],
  );

  if (!queryPlan) {
    return (
      <Empty className="size-full">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <NetworkIcon className="size-6 text-muted-foreground" />
          </EmptyMedia>
          <EmptyTitle>{historyItem ? 'No query plan' : 'No query plan yet'}</EmptyTitle>
          <EmptyDescription>
            {historyItem
              ? 'This response did not include one. Query plans show up here when your gateway returns extensions.queryPlan.'
              : 'Run this operation against a gateway that returns extensions.queryPlan to see how it resolves across subgraphs.'}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="relative size-full">
      <ToggleGroup
        className="absolute top-4 right-4 z-10 bg-card shadow-sm"
        type="single"
        variant="outline"
        value={mode}
        onValueChange={value => setMode(value as 'text' | 'visual')}
      >
        <ToggleGroupItem value="text">
          <AlignLeftIcon className="size-4" />
          Text
        </ToggleGroupItem>
        <ToggleGroupItem value="visual">
          <NetworkIcon className="size-4" />
          Visual
        </ToggleGroupItem>
      </ToggleGroup>
      {mode === 'visual' ? (
        queryPlan.kind === 'FetchPlan' ? (
          <FetchPlanTree key={historyItem?.id} plan={queryPlan} />
        ) : (
          <QueryPlanTree key={historyItem?.id} plan={queryPlan} />
        )
      ) : queryPlan.kind === 'FetchPlan' ? (
        <FetchPlanText key={historyItem?.id} plan={queryPlan} />
      ) : (
        <Editor
          value={renderQueryPlan(queryPlan)}
          defaultLanguage="graphql"
          theme="hive-laboratory"
          options={{ readOnly: true }}
        />
      )}
    </div>
  );
};

export const ResponseSubscription = ({
  historyItem,
}: {
  historyItem?: LaboratoryHistorySubscription | null;
}) => {
  const { isActiveOperationLoading } = useLaboratory();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-12 border-b border-border p-3 text-base font-medium">
        Subscription
        <div className="ml-auto flex items-center gap-2">
          {isActiveOperationLoading ? (
            <Badge variant="default" className="bg-green-400/10 text-green-500">
              Listening
            </Badge>
          ) : (
            <Badge variant="default" className="bg-red-400/10 text-red-500">
              Not listening
            </Badge>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="flex flex-col overflow-hidden">
            {historyItem?.responses
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              .map((response, i) => {
                const value = [
                  `// ${response.createdAt}`,
                  '',
                  JSON.stringify(JSON.parse(response.data), null, 2),
                ].join('\n');

                const height = 20.5 * value.split('\n').length;

                return (
                  <div className="border-b border-border" style={{ height: `${height}px` }} key={i}>
                    <Editor
                      key={response.createdAt}
                      value={value}
                      defaultLanguage="json"
                      theme="hive-laboratory"
                      options={{
                        readOnly: true,
                        scrollBeyondLastLine: false,
                        scrollbar: {
                          vertical: 'hidden',
                          handleMouseWheel: false,
                          alwaysConsumeMouseWheel: false,
                        },
                      }}
                    />
                  </div>
                );
              })}
          </div>
          <ScrollBar />
        </ScrollArea>
      </div>
    </div>
  );
};

export const Response = ({ historyItem }: { historyItem?: LaboratoryHistoryRequest | null }) => {
  const [isFullScreen, setIsFullScreen] = useState(false);

  const isError = useMemo(() => {
    if (!historyItem) {
      return false;
    }

    if (!historyItem.status) {
      return true;
    }

    return (
      historyItem.status < 200 ||
      historyItem.status >= 300 ||
      ('response' in historyItem && JSON.parse(historyItem.response).errors)
    );
  }, [historyItem]);

  return (
    <Tabs
      defaultValue="response"
      className={cn('grid size-full grid-rows-[auto_1fr] bg-card', {
        'absolute inset-0 z-100 size-full': isFullScreen,
      })}
    >
      <TabsList className="h-[50px] w-full items-center justify-start rounded-none border-b bg-transparent p-3">
        {isFullScreen ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="mt-0.5 mr-2 h-6 w-6"
                onClick={() => setIsFullScreen(false)}
              >
                <PanelLeftOpenIcon className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Minimize panel</TooltipContent>
          </Tooltip>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="mt-0.5 mr-2 h-6 w-6"
                onClick={() => setIsFullScreen(true)}
              >
                <PanelLeftCloseIcon className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Maximize panel</TooltipContent>
          </Tooltip>
        )}
        <TabsTrigger value="response" className="grow-0 rounded-sm">
          Response
        </TabsTrigger>
        <TabsTrigger value="headers" className="grow-0 rounded-sm">
          Headers
        </TabsTrigger>
        {historyItem?.preflightLogs && historyItem?.preflightLogs.length > 0 && (
          <TabsTrigger value="preflight" className="grow-0 rounded-sm">
            Preflight
          </TabsTrigger>
        )}
        <TabsTrigger value="query-plan" className="grow-0 rounded-sm">
          Query Plan
        </TabsTrigger>
        {historyItem ? (
          <div className="ml-auto flex items-center gap-2">
            {!!historyItem?.status && (
              <Badge
                className={cn('bg-green-400/10 text-green-500', {
                  'bg-red-400/10 text-red-500': isError,
                })}
              >
                {!isError ? (
                  <CircleCheckIcon className="size-3" />
                ) : (
                  <CircleXIcon className="size-3" />
                )}
                <span>{(historyItem as LaboratoryHistoryRequest).status}</span>
              </Badge>
            )}
            {historyItem?.duration && (
              <Badge variant="outline" className="bg-card">
                <ClockIcon className="size-3" />
                <span>
                  {Math.round((historyItem as LaboratoryHistoryRequest).duration!)}
                  ms
                </span>
              </Badge>
            )}
            {(historyItem as LaboratoryHistoryRequest).size != null && (
              <Badge variant="outline" className="bg-card">
                <FileTextIcon className="size-3" />
                <span>{formatBytes((historyItem as LaboratoryHistoryRequest).size!)}</span>
              </Badge>
            )}
          </div>
        ) : null}
      </TabsList>
      <TabsContent value="response" className="overflow-hidden">
        <ResponseBody historyItem={historyItem} />
      </TabsContent>
      <TabsContent value="query-plan" className="overflow-hidden">
        <ResponseQueryPlan historyItem={historyItem} />
      </TabsContent>
      <TabsContent value="headers" className="overflow-hidden">
        <ResponseHeaders historyItem={historyItem} />
      </TabsContent>
      <TabsContent value="preflight" className="overflow-hidden">
        <ResponsePreflight historyItem={historyItem} />
      </TabsContent>
    </Tabs>
  );
};

const saveToCollectionFormSchema = z.object({
  collectionId: z.string().min(1, 'Collection is required'),
});

export const Query = (props: {
  onAfterOperationRun?: (historyItem: LaboratoryHistory | null) => void;
  operation?: LaboratoryOperation | null;
  onOperationNameChange?: (operationName: string | null) => void;
  isReadOnly?: boolean;
}) => {
  const {
    endpoint,
    runActiveOperation,
    activeOperation,
    isActiveOperationLoading,
    updateActiveOperation,
    collections,
    addOperationToCollection,
    addCollection,
    addHistory,
    stopActiveOperation,
    addResponseToHistory,
    isActiveOperationSubscription,
    runPreflight,
    addTab,
    setActiveTab,
    addOperation,
    checkPermissions,
    preflight,
    setPreflight,
    plugins,
    pluginsState,
    setPluginsState,
    env,
    settings,
  } = useLaboratory();

  const [operationName, setOperationName] = useState<string | null>(null);

  const operation = useMemo(() => {
    return props.operation ?? activeOperation ?? null;
  }, [props.operation, activeOperation]);

  const handleRunOperation = useCallback(async () => {
    if (!operation || !endpoint) {
      return;
    }

    const result = await runPreflight?.(plugins, pluginsState);

    setPluginsState(result?.pluginsState ?? {});

    if (result?.status === 'error') {
      const newItemHistory = addHistory({
        headers: '{}',
        operation,
        preflightLogs: result?.logs ?? [],
        response: `{
          "errors": [
            {
              "message": "Preflight failed check logs for more details"
            }
          ]
        }`,
        createdAt: new Date().toISOString(),
      } as Omit<LaboratoryHistoryRequest, 'id'>);

      props.onAfterOperationRun?.(newItemHistory);
      return;
    }

    if (isActiveOperationSubscription) {
      const newItemHistory = addHistory({
        responses: [],
        operation,
        preflightLogs: result?.logs ?? [],
        createdAt: new Date().toISOString(),
      } as Omit<LaboratoryHistorySubscription, 'id'>);

      void runActiveOperation(endpoint, {
        env: result?.env,
        headers: result?.headers,
        operationName: operationName ?? undefined,
        onResponse: data => {
          addResponseToHistory(newItemHistory.id, data);
        },
      });

      props.onAfterOperationRun?.(newItemHistory);
    } else {
      const startTime = performance.now();

      const response = await runActiveOperation(endpoint, {
        env: result?.env,
        headers: result?.headers,
        operationName: operationName ?? undefined,
      });

      if (!response) {
        return;
      }

      const extensionsResponse = (response.extensions?.response as {
        status: number;
        headers: Record<string, string>;
      }) ?? {
        status: 0,
        headers: {},
      };

      delete response.extensions?.request;
      delete response.extensions?.response;

      if (Object.keys(response.extensions ?? {}).length === 0) {
        delete response.extensions;
      }

      const status = extensionsResponse.status;

      if (status === 0 && response.errors?.length) {
        toast.error('Could not reach endpoint', {
          description: response.errors[0].message,
        });
      }

      const duration = performance.now() - startTime;
      const responseText = JSON.stringify(response, null, 2);
      const size = new TextEncoder().encode(responseText).length;

      const newItemHistory = addHistory({
        status,
        duration,
        size,
        headers: JSON.stringify(extensionsResponse.headers, null, 2),
        operation,
        preflightLogs: result?.logs ?? [],
        response: responseText,
        createdAt: new Date().toISOString(),
      } as Omit<LaboratoryHistoryRequest, 'id'>);

      props.onAfterOperationRun?.(newItemHistory);
    }
  }, [
    operation,
    operationName,
    endpoint,
    isActiveOperationSubscription,
    addHistory,
    runActiveOperation,
    props,
    addResponseToHistory,
    runPreflight,
    pluginsState,
  ]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        e.stopPropagation();

        void handleRunOperation();
      }
    };

    document.addEventListener('keydown', down, { capture: true });
    return () => document.removeEventListener('keydown', down, { capture: true });
  }, [handleRunOperation]);

  const [isSaveToCollectionDialogOpen, setIsSaveToCollectionDialogOpen] = useState(false);

  const saveToCollectionForm = useForm({
    defaultValues: {
      collectionId: '',
    },
    validators: {
      onSubmit: saveToCollectionFormSchema,
    },
    onSubmit: ({ value }) => {
      if (!operation) {
        return;
      }

      const collection = collections.find(c => c.id === value.collectionId);

      if (!collection) {
        addCollection({
          name: value.collectionId,
          operations: [
            {
              id: operation.id ?? '',
              name: operation.name ?? '',
              query: operation.query ?? '',
              variables: operation.variables ?? '',
              headers: operation.headers ?? '',
              extensions: operation.extensions ?? '',
              description: '',
            },
          ],
        });
      } else {
        addOperationToCollection(value.collectionId, {
          id: operation.id ?? '',
          name: operation.name ?? '',
          query: operation.query ?? '',
          variables: operation.variables ?? '',
          headers: operation.headers ?? '',
          extensions: operation.extensions ?? '',
          description: '',
        });
      }

      setIsSaveToCollectionDialogOpen(false);
    },
  });

  const openSaveToCollectionDialog = useCallback(() => {
    saveToCollectionForm.reset({
      collectionId: collections[0]?.id ?? '',
    });

    setIsSaveToCollectionDialogOpen(true);
  }, [saveToCollectionForm, collections]);

  const isActiveOperationSavedToCollection = useMemo(() => {
    return collections.some(c => c.operations.some(o => o.id === operation?.id));
  }, [operation?.id, collections]);

  const share = useCallback(
    (options: { variables?: boolean; headers?: boolean; extensions?: boolean }) => {
      const value = compressToEncodedURIComponent(
        JSON.stringify({
          n: operation?.name,
          q: operation?.query,
          v: options.variables ? operation?.variables : undefined,
          h: options.headers ? operation?.headers : undefined,
          e: options.extensions ? operation?.extensions : undefined,
        }),
      );

      void navigator.clipboard.writeText(
        `${window.location.origin}${window.location.pathname}?share=${value}`,
      );

      toast.success('Operation copied to clipboard');
    },
    [operation],
  );

  const copyAsCurl = useCallback(() => {
    if (!operation || !endpoint) {
      return;
    }

    // Preflight headers already in state; running preflight from a copy would
    // fire its side effects.
    void navigator.clipboard.writeText(
      buildCurlCommand({
        endpoint,
        query: operation.query,
        variables: operation.variables,
        headers: operation.headers,
        extensions: operation.extensions,
        operationName,
        env: env?.variables,
        pluginsState,
        settings,
      }),
    );

    toast.success('cURL command copied to clipboard');
  }, [operation, endpoint, operationName, env, pluginsState, settings]);

  return (
    <div className="grid size-full grid-rows-[auto_1fr] overflow-hidden pb-0">
      <Dialog open={isSaveToCollectionDialogOpen} onOpenChange={setIsSaveToCollectionDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Save operation to collection</DialogTitle>
            <DialogDescription>Save the current operation to a collection.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <form
              id="save-to-collection"
              onSubmit={e => {
                e.preventDefault();
                void saveToCollectionForm.handleSubmit();
              }}
            >
              <FieldGroup>
                {collections.length > 0 ? (
                  <saveToCollectionForm.Field name="collectionId">
                    {field => {
                      const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor={field.name}>Collection</FieldLabel>
                          <Select
                            name={field.name}
                            value={field.state.value}
                            onValueChange={field.handleChange}
                          >
                            <SelectTrigger id={field.name} aria-invalid={isInvalid}>
                              <SelectValue placeholder="Select collection" />
                            </SelectTrigger>
                            <SelectContent>
                              {collections.map(c => (
                                <SelectItem key={c.id} value={c.id}>
                                  {c.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>
                      );
                    }}
                  </saveToCollectionForm.Field>
                ) : (
                  <saveToCollectionForm.Field name="collectionId">
                    {field => {
                      const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor={field.name}>New collection name</FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={e => field.handleChange(e.target.value)}
                            aria-invalid={isInvalid}
                            placeholder="Enter name of the collection"
                            autoComplete="off"
                          />
                          {isInvalid && <FieldError errors={field.state.meta.errors} />}
                        </Field>
                      );
                    }}
                  </saveToCollectionForm.Field>
                )}
              </FieldGroup>
            </form>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit" form="save-to-collection">
              Save to collection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <div className="flex w-full items-center gap-2 overflow-hidden border-b border-border p-3">
        <span className="text-base font-medium">Operation</span>
        {checkPermissions?.('collectionsOperations:create') && (
          <Toggle
            aria-label="Save operation"
            size="sm"
            variant="default"
            pressed={isActiveOperationSavedToCollection}
            disabled={isActiveOperationSavedToCollection}
            className="h-6 data-[state=on]:bg-transparent data-[state=on]:*:[svg]:fill-yellow-500 data-[state=on]:*:[svg]:stroke-yellow-500"
            onClick={openSaveToCollectionDialog}
          >
            <BookmarkIcon className="size-4" />
            {isActiveOperationSavedToCollection ? 'Saved' : 'Save'}
          </Toggle>
        )}
        <div className="ml-auto flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={copyAsCurl}
                variant="ghost"
                size="icon-sm"
                className="size-6 rounded-sm p-1!"
                aria-label="Copy as cURL"
              >
                <SquareTerminal className="size-4 text-muted-foreground" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Copy as cURL</TooltipContent>
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-6 rounded-sm">
                Share
                <MoreHorizontalIcon className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => share({ variables: true })}>
                Share with variables
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => share({ variables: true, extensions: true })}>
                Share with variables and extensions
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => share({ variables: true, headers: true, extensions: true })}
              >
                Share with variables, extensions, headers
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Toggle
            aria-label={preflight?.enabled ? 'Disable preflight' : 'Enable preflight'}
            size="sm"
            variant="default"
            pressed={preflight?.enabled}
            className="h-6 rounded-sm border border-input bg-input/30 shadow-sm hover:bg-input/50 hover:text-accent-foreground data-[state=on]:bg-transparent"
            onClick={() => {
              setPreflight({
                ...(preflight ?? { script: '', enabled: true }),
                enabled: !preflight?.enabled,
              });
            }}
          >
            {preflight?.enabled ? (
              <PowerIcon className="size-4 text-green-500" />
            ) : (
              <PowerOffIcon className="size-4 text-red-500" />
            )}
            Preflight
          </Toggle>
          {!props.isReadOnly ? (
            <Button
              variant="default"
              size="sm"
              className="h-6 rounded-sm"
              onClick={() => {
                if (isActiveOperationLoading) {
                  stopActiveOperation?.();
                } else {
                  void handleRunOperation();
                }
              }}
              disabled={!operation || !endpoint}
            >
              {isActiveOperationLoading ? (
                <>
                  <Spinner className="size-4" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <PlayIcon className="size-4" />
                  <span>Run</span>
                </>
              )}
            </Button>
          ) : (
            <Button
              variant="default"
              size="sm"
              className="h-6 rounded-sm"
              onClick={() => {
                if (!operation) {
                  return;
                }

                setActiveTab(
                  addTab({
                    type: 'operation',
                    data: addOperation(operation),
                  }),
                );
              }}
            >
              <SquarePenIcon className="size-4" />
              Edit
            </Button>
          )}
        </div>
      </div>
      <Editor
        uri={monaco.Uri.file(`operation_${endpoint}.graphql`)}
        variablesUri={variablesUri}
        value={operation?.query ?? ''}
        onChange={value => {
          updateActiveOperation({
            query: value ?? '',
          });
        }}
        onOperationNameChange={operationName => {
          setOperationName(operationName);
          props.onOperationNameChange?.(operationName);
        }}
        language="graphql"
        theme="hive-laboratory"
        options={{
          readOnly: props.isReadOnly,
        }}
      />
    </div>
  );
};

export const Operation = (props: {
  operation?: LaboratoryOperation;
  historyItem?: LaboratoryHistory;
}) => {
  const { activeOperation, history } = useLaboratory();
  const [operationName, setOperationName] = useState<string | null>(null);

  const operation = useMemo(() => {
    return props.operation ?? activeOperation ?? null;
  }, [props.operation, activeOperation]);

  const historyItem = useMemo(() => {
    return (
      props.historyItem ??
      history
        .filter(h => h.operation.id === operation?.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0] ??
      null
    );
  }, [history, props.historyItem, operation?.id]);

  const isReadOnly = useMemo(() => {
    return !!props.historyItem;
  }, [props.historyItem]);

  return (
    <div className="relative size-full bg-card">
      <ResizablePanelGroup orientation="horizontal" className="size-full">
        <ResizablePanel defaultSize="25%">
          <Builder operation={operation} operationName={operationName} isReadOnly={isReadOnly} />
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel minSize="10%" defaultSize="40%">
          <ResizablePanelGroup orientation="vertical">
            <ResizablePanel defaultSize="70%">
              <Query
                operation={operation}
                isReadOnly={isReadOnly}
                onOperationNameChange={setOperationName}
              />
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel minSize="10%" defaultSize="30%">
              <Tabs className="grid size-full grid-rows-[auto_1fr]" defaultValue="variables">
                <TabsList className="h-[49.5px] w-full justify-start rounded-none border-b bg-transparent p-3">
                  <TabsTrigger value="variables" className="grow-0 rounded-sm">
                    Variables
                  </TabsTrigger>
                  <TabsTrigger value="headers" className="grow-0 rounded-sm">
                    Headers
                  </TabsTrigger>
                  <TabsTrigger value="extensions" className="grow-0 rounded-sm">
                    Extensions
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="variables" className="overflow-hidden">
                  <Variables operation={operation} isReadOnly={isReadOnly} />
                </TabsContent>
                <TabsContent value="headers" className="overflow-hidden">
                  <Headers operation={operation} isReadOnly={isReadOnly} />
                </TabsContent>
                <TabsContent value="extensions" className="overflow-hidden">
                  <Extensions operation={operation} isReadOnly={isReadOnly} />
                </TabsContent>
              </Tabs>
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel minSize="10%" defaultSize="35%">
          {historyItem ? (
            <>
              {'responses' in historyItem ? (
                <ResponseSubscription historyItem={historyItem} />
              ) : (
                <Response historyItem={historyItem} />
              )}
            </>
          ) : (
            <Empty className="size-full">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <HistoryIcon className="size-6 text-muted-foreground" />
                </EmptyMedia>
                <EmptyTitle>No history yet</EmptyTitle>
                <EmptyDescription>
                  No response available yet. Run your operation to see the response here.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
};
