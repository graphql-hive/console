import * as itty from 'itty-router';
import { Toucan } from 'toucan-js';
import { AnalyticsEngine, createAnalytics } from './analytics';
import { createArtifactRequestHandler } from './artifact-handler';
import { ArtifactStorageReader } from './artifact-storage-reader';
import { AwsClient } from './aws';
import { UnexpectedError } from './errors';
import { createRequestHandler } from './handler';
import { createIsAppDeploymentActive } from './is-app-deployment-active';
import { createIsKeyValid } from './key-validation';
import { createSdlProxyHandler } from './sdl-proxy';
import { createResponse } from './tracked-response';

type Env = {
  S3_ENDPOINT: string;
  S3_ACCESS_KEY_ID: string;
  S3_SECRET_ACCESS_KEY: string;
  S3_BUCKET_NAME: string;
  S3_SESSION_TOKEN?: string;

  S3_MIRROR_ENDPOINT: string;
  S3_MIRROR_ACCESS_KEY_ID: string;
  S3_MIRROR_SECRET_ACCESS_KEY: string;
  S3_MIRROR_BUCKET_NAME: string;
  S3_MIRROR_SESSION_TOKEN?: string;

  SENTRY_DSN: string;
  /**
   * Name of the environment, e.g. staging, production
   */
  SENTRY_ENVIRONMENT: string;
  /**
   * Id of the release
   */
  SENTRY_RELEASE: string;
  /**
   * Worker's Analytics Engines
   */
  USAGE_ANALYTICS: AnalyticsEngine;
  ERROR_ANALYTICS: AnalyticsEngine;
  RESPONSE_ANALYTICS: AnalyticsEngine;
  R2_ANALYTICS: AnalyticsEngine;
  S3_ANALYTICS: AnalyticsEngine;
  KEY_VALIDATION_ANALYTICS: AnalyticsEngine;

  /**
   * Base URL of the KV storage, used to fetch the schema from the KV storage.
   * If not provided, the schema will be fetched from default KV storage value.
   *
   * @default https://key-cache.graphql-hive.com
   */
  KV_STORAGE_BASE_URL?: string;

  /**
   * Optional proxy for SDL download URLs (see `./sdl-proxy`), enabled if all are set.
   * Path prefix of presigned URLs of the primary bucket (`S3_ENDPOINT`, `S3_BUCKET_NAME`).
   */
  SDL_PROXY_BUCKET_ID?: string;
  /** Path prefix of signed URLs of the API's legacy SDL endpoint. */
  SDL_PROXY_FALLBACK_BUCKET_ID?: string;
  /** The origin of the API that serves the legacy SDL endpoint. */
  SDL_PROXY_FALLBACK_API_ORIGIN?: string;
};

const handler: ExportedHandler<Env> = {
  async fetch(request: Request, env, ctx) {
    const s3 = {
      client: new AwsClient({
        accessKeyId: env.S3_ACCESS_KEY_ID,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY,
        sessionToken: env.S3_SESSION_TOKEN,
        service: 's3',
      }),
      bucketName: env.S3_BUCKET_NAME,
      endpoint: env.S3_ENDPOINT,
    };

    const s3Mirror = {
      client: new AwsClient({
        accessKeyId: env.S3_MIRROR_ACCESS_KEY_ID,
        secretAccessKey: env.S3_MIRROR_SECRET_ACCESS_KEY,
        sessionToken: env.S3_MIRROR_SESSION_TOKEN,
        service: 's3',
      }),
      bucketName: env.S3_MIRROR_BUCKET_NAME,
      endpoint: env.S3_MIRROR_ENDPOINT,
    };

    const analytics = createAnalytics({
      usage: env.USAGE_ANALYTICS,
      error: env.ERROR_ANALYTICS,
      keyValidation: env.KEY_VALIDATION_ANALYTICS,
      response: env.RESPONSE_ANALYTICS,
      r2: env.R2_ANALYTICS,
      s3: env.S3_ANALYTICS,
    });

    const sentry = new Toucan({
      dsn: env.SENTRY_DSN,
      environment: env.SENTRY_ENVIRONMENT,
      release: env.SENTRY_RELEASE,
      dist: 'cdn-worker',
      context: ctx,
      attachStacktrace: true,
      request,
      requestDataOptions: {
        allowedHeaders: [
          'user-agent',
          'accept-encoding',
          'accept',
          'x-real-ip',
          'x-forwarded-for',
          'x-request-id',
          'cf-ipcountry',
          'cf-connecting-ip',
          'cf-ray',
        ],
        allowedSearchParams: /(.*)/,
      },
    });

    const artifactStorageReader = new ArtifactStorageReader(
      s3,
      s3Mirror,
      analytics,
      (message: string) => sentry.addBreadcrumb({ message }),
    );

    const isKeyValid = createIsKeyValid({
      kvStorageBaseUrl: env.KV_STORAGE_BASE_URL,
      waitUntil: p => ctx.waitUntil(p),
      getCache: () => caches.open('artifacts-auth'),
      artifactStorageReader,
      analytics,
      breadcrumb(message: string) {
        sentry.addBreadcrumb({
          message,
        });
      },
      captureException(error) {
        sentry.captureException(error);
      },
    });

    const handleRequest = createRequestHandler({
      async getArtifactAction(targetId, contractName, artifactType, eTag) {
        return artifactStorageReader.readArtifact(targetId, contractName, artifactType, eTag);
      },
      isKeyValid,
      breadcrumb(message: string) {
        sentry.addBreadcrumb({
          message,
        });
      },
      analytics,
      async fetchText(url) {
        // Yeah, it's not globally defined, but it makes no sense to define it globally
        // it's only used here and it's easier to see how it's used
        const retries = 5;
        const initRetryMs = 50;

        for (let i = 0; i <= retries; i++) {
          const fetched = fetch(url, {
            signal: AbortSignal.timeout(2_000),
          });

          if (i === retries) {
            const res = await fetched;
            if (res.ok) {
              return await res.text();
            }

            throw new Error(`Failed to fetch ${url}, status: ${res.status}`);
          }

          try {
            const res = await fetched;
            if (res.ok) {
              return await res.text();
            }
          } catch (error) {
            // Retry also when there's an exception
            console.warn(error);
          }
          await new Promise(resolve =>
            setTimeout(resolve, Math.random() * initRetryMs * Math.pow(2, i)),
          );
        }

        throw new Error('An unknown error occurred, ensure retries is not negative');
      },
    });

    const cache = await caches.open('cdn-responses');

    const handleArtifactRequest = createArtifactRequestHandler({
      isKeyValid,
      analytics,
      breadcrumb(message: string) {
        sentry.addBreadcrumb({ message });
      },
      artifactStorageReader,
      isAppDeploymentActive: createIsAppDeploymentActive({
        artifactStorageReader,
        getCache: () => caches.open('artifacts-auth'),
        waitUntil: p => ctx.waitUntil(p),
      }),
      requestCache: {
        get(request) {
          const cacheKey = new Request(request.url.toString(), request);
          return cache.match(cacheKey);
        },
        set(request, response) {
          ctx.waitUntil(cache.put(request, response.clone()));
        },
      },
    });

    const handleSdlProxyRequest =
      env.SDL_PROXY_BUCKET_ID &&
      env.SDL_PROXY_FALLBACK_BUCKET_ID &&
      env.SDL_PROXY_FALLBACK_API_ORIGIN
        ? createSdlProxyHandler(
            {
              bucket: {
                id: env.SDL_PROXY_BUCKET_ID,
                endpoint: env.S3_ENDPOINT,
                bucketName: env.S3_BUCKET_NAME,
              },
              fallback: {
                id: env.SDL_PROXY_FALLBACK_BUCKET_ID,
                apiOrigin: env.SDL_PROXY_FALLBACK_API_ORIGIN,
              },
            },
            undefined,
            {
              // Requests to the bucket's endpoint do not go through the zone's cache, so the
              // responses are cached explicitly and repeated downloads of a URL stay at the edge.
              match: async request => (await caches.open('sdl-proxy')).match(request),
              put(request, response) {
                ctx.waitUntil(
                  caches
                    .open('sdl-proxy')
                    .then(sdlCache => sdlCache.put(request, response))
                    .catch(error => console.warn('Failed to cache SDL response', error)),
                );
              },
            },
          )
        : () => undefined;

    const { corsify, preflight } = itty.createCors();

    const router = itty
      .Router()
      // Handles all OPTIONS and preflight requests.
      // https://github.com/kwhitley/itty.dev/blob/v4.x/src/routes/itty-router/cors/%2Bpage.md#preflight-middleware
      .all('*', preflight)
      .get(
        '/_health',
        () =>
          new Response('OK', {
            status: 200,
          }),
      )
      // SDL downloads, only matches paths starting with one of its bucket ids.
      .all('*', handleSdlProxyRequest)
      .get('*', handleArtifactRequest)
      // Legacy CDN Handlers
      .get('*', handleRequest);

    return (
      router
        .handle(request, sentry.captureException.bind(sentry))
        .then(response => {
          if (response) {
            return response;
          }

          sentry.addBreadcrumb({
            message: 'No response from router',
          });

          return createResponse(analytics, 'Not found', { status: 404 }, 'unknown', request);
        })
        .catch(error => {
          console.error(error);
          sentry.captureException(error);
          return new UnexpectedError(analytics, request);
        })
        // Adds the appropriate CORS headers to any Response.
        // https://github.com/kwhitley/itty.dev/blob/v4.x/src/routes/itty-router/cors/%2Bpage.md#corsify
        .then(corsify)
    );
  },
};

export default handler;
