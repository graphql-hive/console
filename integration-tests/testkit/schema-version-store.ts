import { AwsClient, createDefaultCredentialProvider } from '@hive/api/modules/cdn/providers/aws';
import { SchemaVersionStore } from '@hive/api/modules/schema/providers/schema-version-store';
import { SdlObjectStore } from '@hive/api/modules/schema/providers/sdl-object-store';
import { NoopLogger } from '@hive/api/modules/shared/providers/logger';
import { S3Config } from '@hive/api/modules/shared/providers/s3-config';
import { S3Writer } from '@hive/api/modules/shared/providers/s3-writer';

/** The buckets the server writes SDL objects to: the primary bucket and the mirror. */
export const sdlObjectBuckets = ['artifacts', 'artifacts-mirror'] as const;

/**
 * A `SchemaVersionStore` that writes SDL objects to the S3 buckets of the integration environment,
 * like the API does.
 */
export function createSchemaVersionStore(
  pool: ConstructorParameters<typeof SchemaVersionStore>[0],
) {
  const destination = (bucket: (typeof sdlObjectBuckets)[number]) => ({
    client: new AwsClient({
      credentialProvider: createDefaultCredentialProvider({
        staticCredentials: { accessKeyId: 'minioadmin', secretAccessKey: 'minioadmin' },
      }),
      service: 's3',
    }),
    endpoint: 'http://127.0.0.1:9000',
    bucket,
  });
  const s3Config = new S3Config([destination('artifacts'), destination('artifacts-mirror')]);
  const logger = new NoopLogger();
  return new SchemaVersionStore(pool, new SdlObjectStore(new S3Writer(s3Config), logger), logger);
}
