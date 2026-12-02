import { AwsClient, createDefaultCredentialProvider } from '@hive/api/modules/cdn/providers/aws';
import { SchemaVersionStore } from '@hive/api/modules/schema/providers/schema-version-store';
import { SdlObjectStore } from '@hive/api/modules/schema/providers/sdl-object-store';
import { NoopLogger } from '@hive/api/modules/shared/providers/logger';
import { S3Config } from '@hive/api/modules/shared/providers/s3-config';
import { S3Writer } from '@hive/api/modules/shared/providers/s3-writer';

/**
 * A `SchemaVersionStore` that writes SDL objects to the S3 bucket of the integration environment,
 * like the API does.
 */
export function createSchemaVersionStore(
  pool: ConstructorParameters<typeof SchemaVersionStore>[0],
) {
  const s3Config = new S3Config([
    {
      client: new AwsClient({
        credentialProvider: createDefaultCredentialProvider({
          staticCredentials: { accessKeyId: 'minioadmin', secretAccessKey: 'minioadmin' },
        }),
        service: 's3',
      }),
      endpoint: 'http://127.0.0.1:9000',
      bucket: 'artifacts',
    },
  ]);
  const logger = new NoopLogger();
  return new SchemaVersionStore(pool, new SdlObjectStore(new S3Writer(s3Config), logger), logger);
}
