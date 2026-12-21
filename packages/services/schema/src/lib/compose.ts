import { createHmac } from 'node:crypto';
import got, { RequestError } from 'got';
import { ASTNode, DocumentNode, GraphQLError, print, printSchema } from 'graphql';
import { validateSDL } from 'graphql/validation/validate.js';
import { z } from 'zod';
import { composeAndValidate, compositionHasErrors } from '@apollo/federation';
import type { ErrorCode } from '@graphql-hive/external-composition';
import { ServiceLogger, SpanKind, trace } from '@hive/service-common';
import * as Sentry from '@sentry/node';
import {
  transformSupergraphToPublicSchema,
  type SchemaContract,
} from '@theguild/federation-composition';
import type { ExternalComposition } from '../types';
import { toValidationError } from './errors';
import { isMemoryLimitError } from './memory-limit';
import { parseSdl } from './parse-sdl';

interface BrokerPayload {
  method: 'POST';
  url: string;
  headers: {
    [key: string]: string;
    'x-hive-signature-256': string;
  };
  body: string;
}

const ExternalCompositionResultSuccessModel = z.object({
  type: z.literal('success'),
  result: z.object({
    supergraph: z.string(),
    sdl: z.string(),
  }),
});

const ExternalCompositionResultFailureModel = z.object({
  type: z.literal('failure'),
  result: z.object({
    supergraph: z.string().nullish(),
    sdl: z.string().nullish(),
    errors: z.array(
      z.object({
        message: z.string(),
        source: z.union([z.literal('composition'), z.literal('graphql')]).default('graphql'),
      }),
    ),
  }),
});

const ExternalCompositionResultModel = z.union([
  ExternalCompositionResultSuccessModel,
  ExternalCompositionResultFailureModel,
]);

type ComposerMethodResultSuccess = {
  type: 'success';
  result: {
    sdl: string;
    supergraph: string;
    supergraphDocumentNode: DocumentNode;
    sdlDocumentNode: DocumentNode;
    /**
     * The distinct `@tag(name:)` values of the supergraph, when the composition collected them
     * (native composition of the supergraph). Otherwise they have to be read from the supergraph.
     */
    tags?: Array<string>;
  };
};

type ComposerMethodResultError = z.TypeOf<typeof ExternalCompositionResultFailureModel> & {
  /** The result contains a network error */
  includesNetworkError: boolean;
  /** The result contains an internal unexpected exception */
  includesException: boolean;
};

export type ComposerMethodResult = ComposerMethodResultError | ComposerMethodResultSuccess;

export function composeFederationV1(
  subgraphs: Array<{
    typeDefs: DocumentNode;
    name: string;
    url: string | undefined;
  }>,
  logger?: ServiceLogger,
): ComposerMethodResult {
  let result: ReturnType<typeof composeAndValidate>;
  try {
    result = composeAndValidate(subgraphs);
  } catch (error) {
    if (!isCompositionOrValidationError(error)) {
      return unexpectedCompositionFailure(error, logger);
    }

    return {
      type: 'failure',
      result: { errors: [toValidationError(error, 'composition')], sdl: undefined },
      includesNetworkError: false,
      includesException: false,
    };
  }

  if (compositionHasErrors(result)) {
    return {
      type: 'failure',
      result: {
        errors: result.errors.map(errorWithPossibleCode),
        sdl: result.schema ? printSchema(result.schema) : undefined,
      },
      includesNetworkError: false,
      includesException: false,
    };
  }

  return successWithLazyDocumentNodes({
    supergraph: result.supergraphSdl,
    sdl: printSchema(result.schema),
  });
}

export type SubgraphInput = {
  typeDefs: DocumentNode;
  name: string;
  url: string | undefined;
};

type NativeComposition = typeof import('@graphql-hive/federation-composition-wasm');
/** A supergraph's or a contract's result; a supergraph's `CompositionResult` is one, plus `tags`. */
type NativeCompositionResult =
  import('@graphql-hive/federation-composition-wasm').ContractCompositionResult;

let nativeComposition: Promise<NativeComposition> | undefined;
/** The module once loaded, to read its memory without loading it. */
let loadedNativeComposition: NativeComposition | undefined;
let nativeCompositionMemoryLimitBytes: number | null = null;

/** Loaded on first use only: threads that never compose natively skip instantiating the module. */
function loadNativeComposition() {
  nativeComposition ??= import('@graphql-hive/federation-composition-wasm').then(
    module => {
      module.setMemoryLimit(nativeCompositionMemoryLimitBytes);
      loadedNativeComposition = module;
      return module;
    },
    error => {
      nativeComposition = undefined;
      throw error;
    },
  );
  return nativeComposition;
}

/**
 * Limits the WebAssembly memory of native composition in this thread to `bytes`, or removes the
 * limit (`null`). Each worker thread has its own WebAssembly instance, and so its own limit. A
 * composition beyond it throws an error with `code: "ERR_WASM_MEMORY_LIMIT"`.
 */
export function setNativeCompositionMemoryLimit(bytes: number | null) {
  nativeCompositionMemoryLimitBytes = bytes;
  loadedNativeComposition?.setMemoryLimit(bytes);
}

/**
 * The WebAssembly memory of native composition in this thread, in bytes, or `null` if this thread
 * has not composed natively. WebAssembly memory never shrinks, so it is the most this thread's
 * instance has held so far.
 */
export function nativeCompositionMemoryBytes(): number | null {
  return loadedNativeComposition?.memoryUsage() ?? null;
}

let nativeCompositionTrapped = false;

/**
 * Whether a native composition trapped the WebAssembly instance (a Rust panic, or the memory
 * limit) since the last call. The package then loads a fresh instance, but the trapped one is not
 * reliably freed, and its memory is not in `nativeCompositionMemoryBytes`. The worker is replaced.
 */
export function takeNativeCompositionTrapped(): boolean {
  const trapped = nativeCompositionTrapped;
  nativeCompositionTrapped = false;
  return trapped;
}

/** The error native composition throws for SDL that does not parse. */
function isSyntaxError(error: unknown): error is Error {
  return (
    error instanceof Error &&
    !isWebAssemblyTrap(error) &&
    !('rustPanicLocation' in error) &&
    error.message.startsWith('Syntax Error:')
  );
}

/** A trap, or the error the package throws for one (with the trap as its `cause`). */
function isWebAssemblyTrap(error: unknown): boolean {
  return (
    error instanceof WebAssembly.RuntimeError ||
    (error instanceof Error && error.cause instanceof WebAssembly.RuntimeError)
  );
}

/**
 * Native Federation v2 composition through `@graphql-hive/federation-composition-wasm`, the Rust
 * port of `@theguild/federation-composition` compiled to WebAssembly. Composes the supergraph and its contracts in one go.
 * Contracts are derived from the composed supergraph state instead of being composed from scratch.
 */
export async function composeFederationV2(
  subgraphs: Array<{ name: string; url: string | undefined; sdl: string }>,
  contracts: Array<SchemaContract>,
  logger?: ServiceLogger,
): Promise<{
  supergraph: ComposerMethodResult;
  contracts: Array<ComposerMethodResult>;
}> {
  logger?.debug(
    'Compose subgraphs using native federation v2. (subgraphs=%o, contracts=%s)',
    subgraphs.map(s => s.name),
    contracts.length,
  );
  try {
    const { composeServicesWithContracts } = await loadNativeComposition();
    const result = composeServicesWithContracts(
      subgraphs.map(subgraph => ({
        name: subgraph.name,
        url: subgraph.url,
        sdl: subgraph.sdl,
      })),
      contracts.map(contract => ({
        filter: {
          include: Array.from(contract.filter.include),
          exclude: Array.from(contract.filter.exclude),
        },
        removeUnreachableTypes: contract.removeUnreachableTypes,
      })),
    );
    try {
      return {
        // Only the supergraph's result has `tags`: a contract's filter replaced every `@tag`.
        // Read before `dispose()`, after which a value not read before throws.
        supergraph: toComposerMethodResult(result.supergraph, logger, () => result.supergraph.tags),
        contracts: result.contracts.map(contract => toComposerMethodResult(contract, logger)),
      };
    } finally {
      // The SDLs are read above. Free the WebAssembly memory now: V8 does not account for it,
      // so it would otherwise stay allocated until a GC happens to collect the results.
      result.dispose();
    }
  } catch (error) {
    if (isWebAssemblyTrap(error)) {
      nativeCompositionTrapped = true;
    }
    // Fails the task, so the scheduler replaces the worker and the user gets "Composition
    // exceeded resource limits" instead of an unexpected error.
    if (isMemoryLimitError(error)) {
      throw error;
    }
    // The subgraphs are not parsed in JavaScript, so SDL that does not parse is first rejected
    // here. Thrown as a `GraphQLError`, as `parse` would, so it is reported as a graphql error.
    if (isSyntaxError(error)) {
      throw new GraphQLError(error.message);
    }
    const failure = unexpectedCompositionFailure(error, logger);
    return { supergraph: failure, contracts: contracts.map(() => failure) };
  }
}

function toComposerMethodResult(
  result: NativeCompositionResult,
  logger: ServiceLogger | undefined,
  readTags?: () => Array<string> | undefined,
): ComposerMethodResult {
  if (result.errors) {
    logger?.debug('Native composition failed with composition errors.');
    return {
      type: 'failure',
      result: {
        // Mirrors `errorWithPossibleCode`: errors with an `extensions.code` are composition errors.
        errors: result.errors.map(error => ({
          message: error.message,
          source: error.code ? ('composition' as const) : ('graphql' as const),
        })),
        sdl: undefined,
      },
      includesNetworkError: false,
      includesException: false,
    };
  }

  logger?.debug('Native composition succeeded.');

  // `publicSdl` is computed when first read, and throws where upstream throws.
  // Callers catch that through `composeFederationV2`.
  return successWithLazyDocumentNodes({
    supergraph: result.supergraphSdl,
    sdl: result.publicSdl,
    tags: readTags?.(),
  });
}

/**
 * A successful composition whose ASTs are parsed when first read. For large supergraphs each AST
 * is up to hundreds of MB, and most are never read: the supergraph only needs
 * `supergraphDocumentNode` for its tags when the composition did not collect them, and a contract
 * only needs either when it removes unreachable types. Parsing all of them eagerly pushed
 * compositions past the worker's heap limit (ERR_WORKER_OUT_OF_MEMORY).
 *
 * Only for SDL from our own composition: a syntax error would throw when an AST is read.
 */
function successWithLazyDocumentNodes(args: {
  supergraph: string;
  sdl: string;
  tags?: Array<string>;
}): ComposerMethodResultSuccess {
  const { supergraph, sdl, tags } = args;
  let supergraphDocumentNode: DocumentNode | undefined;
  let sdlDocumentNode: DocumentNode | undefined;

  return {
    type: 'success',
    result: {
      supergraph,
      sdl,
      tags,
      get supergraphDocumentNode() {
        return (supergraphDocumentNode ??= parseSdl(supergraph));
      },
      get sdlDocumentNode() {
        return (sdlDocumentNode ??= parseSdl(sdl));
      },
    },
  };
}

function unexpectedCompositionFailure(
  error: unknown,
  logger: ServiceLogger | undefined,
): ComposerMethodResultError {
  logger?.error('Unexpected error during composition.');
  logger?.error(error);
  Sentry.captureException(error);

  return {
    type: 'failure',
    result: {
      errors: [
        {
          message: 'Unexpected composition error.',
          source: 'composition',
        },
      ],
      sdl: undefined,
    },
    includesNetworkError: false,
    includesException: true,
  };
}

export async function composeExternalFederation(args: {
  logger?: ServiceLogger;
  subgraphs: Array<SubgraphInput>;
  decrypt: (value: string) => string;
  external: Exclude<ExternalComposition, null>;
  /** Epoch milliseconds by which the external composition service must have responded. */
  deadline: number;
  requestId: string;

  /**
   * Configuration option to use the supergraph SDL and transform it to the public
   * SDL instead of taking the public SDL from the external composition result.
   *
   * This is used to support some existing implementations from customers that are
   * incorrectly returning supergraph directives in their public SDL. This is intended
   * to be deprecated in the future once all customers have addressed their implementation.
   */
  transformToPublicSdl?: boolean;
}): Promise<ComposerMethodResult> {
  args.logger?.debug(
    'Using external composition service (url=%s, schemas=%s)',
    args.external.endpoint,
    args.subgraphs.length,
  );
  const body = JSON.stringify(
    args.subgraphs.map(subgraph => {
      return {
        sdl: print(subgraph.typeDefs),
        name: subgraph.name,
        url: 'url' in subgraph && typeof subgraph.url === 'string' ? subgraph.url : undefined,
      };
    }),
  );

  const signature = hash(args.decrypt(args.external.encryptedSecret), 'sha256', body);
  args.logger?.debug(
    'Calling external composition service (url=%s, broker=%s)',
    args.external.endpoint,
    args.external.broker ? 'yes' : 'no',
  );

  const request = {
    url: args.external.endpoint,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'x-hive-signature-256': signature,
    } as const,
    body,
  };

  const externalResponse = await (args.external.broker
    ? callExternalServiceViaBroker(
        args.external.broker,
        {
          method: 'POST',
          ...request,
        },
        args.logger,
        args.deadline,
        args.requestId,
      )
    : callExternalService(request, args.logger, args.deadline));

  args.logger?.debug('Got response from external composition service, trying to safe parse');

  if (externalResponse.type === 'error') {
    return externalResponse.data;
  }

  const parseResult = ExternalCompositionResultModel.safeParse(externalResponse.data);

  if (!parseResult.success) {
    args.logger?.error(
      'External composition failure: invalid shape of data: %o',
      parseResult.error,
    );
    return externalCompositionFailure(
      'External composition failure: invalid shape of data returned from service',
    );
  }

  if (parseResult.data.type === 'success') {
    args.logger?.debug('External composition successful, checking compatibility');

    await checkExternalCompositionCompatibility(args.logger, parseResult.data.result.sdl);

    const supergraph = parseResult.data.result.supergraph;
    let sdl = parseResult.data.result.sdl;
    // Parsed eagerly, unlike our own compositions: parsing validates the SDL the service returned.
    try {
      const supergraphDocumentNode = parseSdl(supergraph);

      let sdlDocumentNode: ASTNode;
      if (args.transformToPublicSdl) {
        /**
         * Ensure the externally composed schema doesn't include supergraph SDL
         * This is done for us in the native composition library
         * https://github.com/graphql-hive/federation-composition/blob/77d6b4ece2abacf94164beafb4e7f5961f726755/src/compose.ts#L228
         */
        sdlDocumentNode = transformSupergraphToPublicSchema(supergraphDocumentNode);
        sdl = print(sdlDocumentNode);
      } else {
        sdlDocumentNode = parseSdl(sdl);
      }
      return {
        type: 'success',
        result: {
          supergraph,
          supergraphDocumentNode,
          sdl,
          sdlDocumentNode,
        },
      };
    } catch (error) {
      args.logger?.error(
        'External composition returned SDL that cannot be processed. (error=%s)',
        error,
      );
      const detail = error instanceof GraphQLError ? `: ${error.message}` : '';
      return externalCompositionFailure(
        `External composition failure: invalid SDL returned from service${detail}`,
      );
    }
  }

  return {
    ...parseResult.data,
    includesNetworkError: false,
    includesException: false,
  };
}

async function checkExternalCompositionCompatibility(
  logger: ServiceLogger | undefined,
  maybeSdl: string,
) {
  let parsed: DocumentNode | undefined;
  let errors: ReadonlyArray<GraphQLError> | undefined;
  try {
    parsed = parseSdl(maybeSdl);
    errors = validateSDL(parsed);
  } catch (err) {
    if (parsed === undefined) {
      return;
    }
    Sentry.captureException(err);
  } finally {
    if (errors === undefined || errors.length > 0) {
      logger?.warn(`External composition GraphQL validity check failed. (info=%o)`, {
        isParseSuccessful: parsed !== undefined,
        validationErrors: errors?.map(e => e.message) ?? null,
      });
    } else {
      logger?.debug(`External composition GraphQL validity check passed.`);
    }
  }
}

/**
 * Whether an error thrown by `composeAndValidate` is an expected composition or validation error.
 * The only ones it throws are for an invalid `@key`, `@requires` or `@provides` field set, from
 * `parseFieldSet`: a `GraphQLError` for a syntax error, a plain `Error` for the two rules below.
 */
function isCompositionOrValidationError(error: unknown) {
  return (
    error instanceof GraphQLError ||
    (error instanceof Error &&
      (error.message.startsWith('Invalid FieldSet provided:') ||
        error.message.startsWith('Field sets may not contain fragment spreads')))
  );
}

function externalCompositionFailure(message: string): ComposerMethodResultError {
  return {
    type: 'failure',
    result: {
      supergraph: null,
      sdl: null,
      errors: [{ message, source: 'composition' }],
    },
    includesNetworkError: false,
    includesException: true,
  };
}

function errorWithPossibleCode(error: unknown) {
  if (error instanceof GraphQLError && error.extensions?.code) {
    return toValidationError(error, 'composition');
  }

  return toValidationError(error, 'graphql');
}

function hash(secret: string, alg: string, value: string) {
  return createHmac(alg, secret).update(value, 'utf-8').digest('hex');
}

async function callExternalServiceViaBroker(
  broker: {
    endpoint: string;
    signature: string;
  },
  payload: BrokerPayload,
  logger: ServiceLogger | undefined,
  deadline: number,
  requestId: string,
) {
  return callExternalService(
    {
      url: broker.endpoint,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'x-hive-signature': broker.signature,
        'x-request-id': requestId,
      },
      body: JSON.stringify(payload),
    },
    logger,
    deadline,
  );
}

async function callExternalService(
  input: { url: string; headers: Record<string, string>; body: string },
  logger: ServiceLogger | undefined,
  deadline: number,
): Promise<
  /** external service got called and response body was delivered */
  | { type: 'success'; data: unknown }
  /** calling external service failed; return an error */
  | { type: 'error'; data: Extract<ComposerMethodResult, { type: 'failure' }> }
> {
  const tracer = trace.getTracer('external-composition');
  const parsedUrl = new URL(input.url);
  const span = tracer.startSpan('External Composition', {
    kind: SpanKind.CLIENT,
    attributes: {
      'http.client': 'got',
      'client.address': parsedUrl.hostname,
      'client.port': parsedUrl.port,
      'http.method': 'POST',
      'http.route': parsedUrl.pathname,
    },
  });

  // One deadline covers the request and all of its retries: a fast failure (connection refused,
  // reset, 5xx) is retried with the time that is left, while a slow service gets the whole budget
  // for its first attempt and is not called again once the budget is spent.
  const startedAt = Date.now();
  const remainingMs = deadline - startedAt;
  const controller = new AbortController();
  let abortTimer: NodeJS.Timeout | undefined;

  const timedOut = () => {
    const elapsedMs = Date.now() - startedAt;
    const reason =
      remainingMs <= 0
        ? 'the time budget for external composition was already spent'
        : `no response from the external composition service after ${elapsedMs}ms`;
    span.setAttribute('error.type', 'timeout');
    span.setAttribute('error.message', reason);
    logger?.error('External composition timed out. (url=%s, reason=%s)', input.url, reason);

    return {
      type: 'error' as const,
      data: {
        type: 'failure' as const,
        result: {
          sdl: null,
          supergraph: null,
          errors: [
            {
              message: `External composition timed out: ${reason}`,
              source: 'composition' as const,
            },
          ],
        },
        includesNetworkError: true,
        includesException: false,
      },
    };
  };

  try {
    logger?.debug(
      'Calling external composition service (url=%s, remainingMs=%s)',
      input.url,
      remainingMs,
    );

    if (remainingMs <= 0) {
      return timedOut();
    }

    abortTimer = setTimeout(() => controller.abort(), remainingMs);

    const response = await got(input.url, {
      method: 'POST',
      headers: input.headers,
      body: input.body,
      responseType: 'text',
      signal: controller.signal,
      retry: {
        limit: 3,
        methods: ['POST', ...(got.defaults.options.retry.methods ?? [])],
        statusCodes: [404].concat(got.defaults.options.retry.statusCodes ?? []),
        backoffLimit: 500,
      },
    });

    span.setAttribute('http.response.body.size', response.rawBody.length);
    span.setAttribute('http.response.status_code', response.statusCode);
    span.end();

    let data: unknown;
    try {
      data = JSON.parse(response.body);
    } catch {
      data = response.body;
    }

    return { type: 'success', data };
  } catch (error) {
    if (error instanceof RequestError) {
      if (controller.signal.aborted) {
        return timedOut();
      }

      if (!error.response) {
        let message = error.message;

        if (!message && error.cause instanceof AggregateError) {
          message = error.cause.message;

          if (!message) {
            message = error.cause.errors[0].message;
          }
        }

        span.setAttribute('error.code', error.code);
        span.setAttribute('error.type', error.name);
        span.setAttribute('error.message', message);

        logger?.error(
          'Network error during external composition without response. (errorName=%s, code=%s, message=%s)',
          error.name,
          error.code,
          message,
        );

        return {
          type: 'error',
          data: {
            type: 'failure',
            result: {
              sdl: null,
              supergraph: null,
              errors: [
                {
                  message: `A network error occurred during external composition: "${error.code} ${message}"`,
                  source: 'composition',
                },
              ],
            },
            includesNetworkError: true,
            includesException: false,
          },
        };
      }

      if (error.response) {
        span.setAttribute('http.response.status_code', error.response.statusCode);
        const message = error.response.body ? error.response.body : error.response.statusMessage;

        // If the response is a string starting with ERR_ it's a special error returned by the composition service.
        // We don't want to throw an error in this case, but instead return a failure result.
        if (typeof message === 'string') {
          const translatedMessage = translateMessage(message);
          span.setAttribute('error.message', translatedMessage || '');
          span.setAttribute('error.type', error.name);

          if (translatedMessage) {
            return {
              type: 'error',
              data: {
                type: 'failure',
                result: {
                  errors: [
                    {
                      message: `External composition failure: ${translatedMessage}`,
                      source: 'composition',
                    },
                  ],
                },
                includesNetworkError: true,
                includesException: false,
              },
            };
          }
        }

        logger?.error(
          'Network error, will return failure (url=%s, status=%s, message=%s)',
          input.url,
          error.response.statusCode,
          error.message,
        );

        logger?.error(error);

        span.setAttribute('error.message', error.message || '');
        span.setAttribute('error.type', error.name);

        return {
          type: 'error',
          data: {
            type: 'failure',
            result: {
              errors: [
                {
                  message: `External composition network failure: ${error.message}`,
                  source: 'composition',
                },
              ],
            },
            includesNetworkError: true,
            includesException: false,
          },
        };
      }
    }

    logger?.error('encountered an unexpected error, throwing. error=%s', error);

    throw error;
  } finally {
    clearTimeout(abortTimer);
    span.end();
  }
}

const codeToExplanationMap: Record<ErrorCode, string> = {
  ERR_EMPTY_BODY: 'The body of the request is empty',
  ERR_INVALID_SIGNATURE: 'The signature is invalid. Please check your secret',
};

function translateMessage(errorCode: string) {
  const explanation = codeToExplanationMap[errorCode as ErrorCode];

  if (explanation) {
    return `(${errorCode}) ${explanation}`;
  }
}
