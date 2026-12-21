import { z } from 'zod';

const emptyString = <T extends z.ZodType>(input: T) =>
  z.preprocess((value: unknown) => (value === '' ? undefined : value), input);

const AwsIamAuthToggle = emptyString(z.union([z.literal('0'), z.literal('1')]).optional());

const S3Model = z.object({
  S3_ENDPOINT: emptyString(z.url().optional()),
  S3_BUCKET_NAME: emptyString(z.string().optional()),
  S3_ACCESS_KEY_ID: emptyString(z.string().optional()),
  S3_SECRET_ACCESS_KEY: emptyString(z.string().optional()),
  S3_SESSION_TOKEN: emptyString(z.string().optional()),
  S3_AWS_IAM_AUTH_ENABLED: AwsIamAuthToggle,
});

const S3MirrorModel = z.union([
  z.object({
    S3_MIRROR: z.union([z.literal('0'), z.literal('')]).optional(),
  }),
  z.object({
    S3_MIRROR: z.literal('1'),
    S3_MIRROR_ENDPOINT: z.url(),
    S3_MIRROR_BUCKET_NAME: z.string(),
    S3_MIRROR_ACCESS_KEY_ID: emptyString(z.string().optional()),
    S3_MIRROR_SECRET_ACCESS_KEY: emptyString(z.string().optional()),
    S3_MIRROR_SESSION_TOKEN: emptyString(z.string().optional()),
    S3_MIRROR_AWS_IAM_AUTH_ENABLED: AwsIamAuthToggle,
  }),
]);

export type S3DestinationConfig = {
  endpoint: string;
  bucketName: string;
  // null when AWS IAM auth is enabled for the destination
  credentials: {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken: string | undefined;
  } | null;
};

export type S3Config = {
  s3: S3DestinationConfig;
  s3Mirror: S3DestinationConfig | null;
};

export type ParseS3ConfigFromEnvironmentResult =
  | { type: 'error'; errors: Array<string> }
  // config is null when S3 is not configured
  | { type: 'ok'; config: S3Config | null };

function parseS3Destination(
  args: {
    prefix: 'S3' | 'S3_MIRROR';
    endpoint: string;
    bucketName: string;
    accessKeyId: string | undefined;
    secretAccessKey: string | undefined;
    sessionToken: string | undefined;
    awsIamAuthEnabled: boolean;
  },
  errors: Array<string>,
): S3DestinationConfig | null {
  if (args.awsIamAuthEnabled) {
    return { endpoint: args.endpoint, bucketName: args.bucketName, credentials: null };
  }

  if (!args.accessKeyId || !args.secretAccessKey) {
    errors.push(
      `${args.prefix}_AWS_IAM_AUTH_ENABLED is not enabled so static credentials are required: ${args.prefix}_ACCESS_KEY_ID, ${args.prefix}_SECRET_ACCESS_KEY`,
    );
    return null;
  }

  return {
    endpoint: args.endpoint,
    bucketName: args.bucketName,
    credentials: {
      accessKeyId: args.accessKeyId,
      secretAccessKey: args.secretAccessKey,
      sessionToken: args.sessionToken,
    },
  };
}

export function parseS3ConfigFromEnvironment(
  env: NodeJS.ProcessEnv,
): ParseS3ConfigFromEnvironmentResult {
  const s3ParseResult = S3Model.safeParse(env);
  const s3MirrorParseResult = S3MirrorModel.safeParse(env);

  if (!s3ParseResult.success || !s3MirrorParseResult.success) {
    return {
      type: 'error',
      errors: [s3ParseResult, s3MirrorParseResult].flatMap(result =>
        result.success ? [] : [z.prettifyError(result.error)],
      ),
    };
  }

  const s3 = s3ParseResult.data;
  const s3Mirror = s3MirrorParseResult.data;
  const errors: Array<string> = [];
  let s3Config: S3DestinationConfig | null = null;
  let s3MirrorConfig: S3DestinationConfig | null = null;

  if (s3.S3_ENDPOINT && s3.S3_BUCKET_NAME) {
    s3Config = parseS3Destination(
      {
        prefix: 'S3',
        endpoint: s3.S3_ENDPOINT,
        bucketName: s3.S3_BUCKET_NAME,
        accessKeyId: s3.S3_ACCESS_KEY_ID,
        secretAccessKey: s3.S3_SECRET_ACCESS_KEY,
        sessionToken: s3.S3_SESSION_TOKEN,
        awsIamAuthEnabled: s3.S3_AWS_IAM_AUTH_ENABLED === '1',
      },
      errors,
    );
  } else if (s3.S3_ENDPOINT || s3.S3_BUCKET_NAME || s3Mirror.S3_MIRROR === '1') {
    errors.push(
      'S3_ENDPOINT and S3_BUCKET_NAME must both be set to enable S3 (S3_MIRROR requires them too).',
    );
  }

  if (s3Mirror.S3_MIRROR === '1') {
    s3MirrorConfig = parseS3Destination(
      {
        prefix: 'S3_MIRROR',
        endpoint: s3Mirror.S3_MIRROR_ENDPOINT,
        bucketName: s3Mirror.S3_MIRROR_BUCKET_NAME,
        accessKeyId: s3Mirror.S3_MIRROR_ACCESS_KEY_ID,
        secretAccessKey: s3Mirror.S3_MIRROR_SECRET_ACCESS_KEY,
        sessionToken: s3Mirror.S3_MIRROR_SESSION_TOKEN,
        awsIamAuthEnabled: s3Mirror.S3_MIRROR_AWS_IAM_AUTH_ENABLED === '1',
      },
      errors,
    );
  }

  if (errors.length > 0) {
    return { type: 'error', errors };
  }

  return {
    type: 'ok',
    config: s3Config ? { s3: s3Config, s3Mirror: s3MirrorConfig } : null,
  };
}
