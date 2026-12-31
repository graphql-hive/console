# Workflow Service

Services for running asynchronous tasks and cron jobs. E.g. sending email, webhooks or other
maintenance/clen up tasks.

## Structure

```
# Definition of Webook Payload Models using zod
src/webhooks/*
# Task Definitions
src/tasks/*
# General lib
src/lib/*
```

## References

- [Graphile Worker Documentation](https://worker.graphile.org/)

## Configuration

| Name                                      | Required                                              | Description                                                                                                                | Example Value                                        |
| ----------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `PORT`                                    | No                                                    | The port this service is running on.                                                                                       | `6260`                                               |
| `POSTGRES_SSL`                            | No                                                    | Whether the postgres connection should be established via SSL.                                                             | `1` (enabled) or `0` (disabled)                      |
| `POSTGRES_HOST`                           | **Yes**                                               | Host of the postgres database                                                                                              | `127.0.0.1`                                          |
| `POSTGRES_PORT`                           | **Yes**                                               | Port of the postgres database                                                                                              | `5432`                                               |
| `POSTGRES_DB`                             | **Yes**                                               | Name of the postgres database.                                                                                             | `registry`                                           |
| `POSTGRES_USER`                           | **Yes**                                               | User name for accessing the postgres database.                                                                             | `postgres`                                           |
| `POSTGRES_PASSWORD`                       | No                                                    | Password for accessing the postgres database.                                                                              | `postgres`                                           |
| `AWS_REGION`                              | No                                                    | The global AWS region for the service. Used as the default region for AWS connections.                                     | `us-east-1`                                          |
| `POSTGRES_AWS_IAM_AUTH_ENABLED`           | No                                                    | Enable AWS IAM authentication for Aurora/RDS PostgreSQL (uses SigV4 token instead of password).                            | `1` (enabled) or `0` (disabled)                      |
| `POSTGRES_AWS_REGION`                     | No                                                    | AWS region for RDS IAM auth token generation. Required when `POSTGRES_AWS_IAM_AUTH_ENABLED` is `1`.                        | `us-east-1`                                          |
| `EMAIL_FROM`                              | **Yes**                                               | The email address used for sending emails                                                                                  | `kamil@graphql-hive.com`                             |
| `EMAIL_PROVIDER`                          | **Yes**                                               | The email provider that should be used for sending emails.                                                                 | `smtp` or `postmark` or `mock`                       |
| `EMAIL_PROVIDER_SMTP_PROTOCOL`            | No (**Yes** if `EMAIL_PROVIDER` is set to `smtp`)     | The protocol used for the smtp server                                                                                      | `smtp` or `smtps`                                    |
| `EMAIL_PROVIDER_SMTP_HOST`                | No (**Yes** if `EMAIL_PROVIDER` is set to `smtp`)     | The host of the smtp server                                                                                                | `127.0.0.1`                                          |
| `EMAIL_PROVIDER_SMTP_PORT`                | No (**Yes** if `EMAIL_PROVIDER` is set to `smtp`)     | The port of the smtp server                                                                                                | `25`                                                 |
| `EMAIL_PROVIDER_SMTP_AUTH_USERNAME`       | No (**Yes** if `EMAIL_PROVIDER` is set to `smtp`)     | The username for the smtp server.                                                                                          | `letmein`                                            |
| `EMAIL_PROVIDER_SMTP_AUTH_PASSWORD`       | No (**Yes** if `EMAIL_PROVIDER` is set to `smtp`)     | The password for the smtp server.                                                                                          | `letmein`                                            |
| `EMAIL_PROVIDER_SMTP_REJECT_UNAUTHORIZED` | No                                                    | Whether the smtp server certificate must be valid. Set to `0` to allow self-signed certificates.                           | `1` (default) or `0`                                 |
| `EMAIL_PROVIDER_SMTP_IGNORE_TLS`          | No                                                    | Set to `1` to never use STARTTLS, even if the smtp server advertises support for it.                                       | `0` (default) or `1`                                 |
| `EMAIL_PROVIDER_POSTMARK_TOKEN`           | No (**Yes** if `EMAIL_PROVIDER` is set to `postmark`) | The postmark token.                                                                                                        | `abcdefg123`                                         |
| `EMAIL_PROVIDER_POSTMARK_MESSAGE_STREAM`  | No (**Yes** if `EMAIL_PROVIDER` is set to `postmark`) | The postmark message stream.                                                                                               | `abcdefg123`                                         |
| `EMAIL_PROVIDER_POSTMARK_ENDPOINT`        | No                                                    | Base URL of the Postmark API or a [compatible service](#postmark-compatible-endpoint).                                     | `https://api.postmarkapp.com` (default)              |
| `ENCRYPTION_SECRET`                       | No                                                    | Secret for decrypting stored secrets. Must match the API service. Slack metric-alert notifications are skipped without it. | `8ebe95cg21c1fee355e9fa32c8c33141`                   |
| `S3_ENDPOINT`                             | No                                                    | The S3 endpoint of the CDN bucket (same values as the API service). Enables removing CDN artifacts of deleted targets.     | `http://localhost:9000`                              |
| `S3_BUCKET_NAME`                          | No (**Yes** if `S3_ENDPOINT` is set)                  | The S3 bucket name.                                                                                                        | `artifacts`                                          |
| `S3_ACCESS_KEY_ID`                        | No (**Yes** without `S3_AWS_IAM_AUTH_ENABLED`)        | The S3 access key id.                                                                                                      | `minioadmin`                                         |
| `S3_SECRET_ACCESS_KEY`                    | No (**Yes** without `S3_AWS_IAM_AUTH_ENABLED`)        | The S3 secret access key.                                                                                                  | `minioadmin`                                         |
| `S3_SESSION_TOKEN`                        | No                                                    | The S3 session token.                                                                                                      | `dummytoken`                                         |
| `S3_AWS_IAM_AUTH_ENABLED`                 | No                                                    | Whether to use AWS IAM auth (e.g. Pod Identity) instead of static credentials. Requires `AWS_REGION`.                      | `1` (enabled) or `0` (disabled)                      |
| `S3_MIRROR`                               | No                                                    | Whether the S3 mirror is enabled (same `S3_MIRROR_*` values as the API service).                                           | `1` (enabled) or `0` (disabled)                      |
| `S3_MIRROR_ENDPOINT`                      | No (**Yes** if `S3_MIRROR` is `1`)                    | The S3 endpoint.                                                                                                           | `http://localhost:9000`                              |
| `S3_MIRROR_BUCKET_NAME`                   | No (**Yes** if `S3_MIRROR` is `1`)                    | The S3 bucket name.                                                                                                        | `artifacts`                                          |
| `S3_MIRROR_ACCESS_KEY_ID`                 | No (**Yes** without `S3_MIRROR_AWS_IAM_AUTH_ENABLED`) | The S3 access key id.                                                                                                      | `minioadmin`                                         |
| `S3_MIRROR_SECRET_ACCESS_KEY`             | No (**Yes** without `S3_MIRROR_AWS_IAM_AUTH_ENABLED`) | The S3 secret access key.                                                                                                  | `minioadmin`                                         |
| `S3_MIRROR_SESSION_TOKEN`                 | No                                                    | The S3 session token.                                                                                                      | `dummytoken`                                         |
| `S3_MIRROR_AWS_IAM_AUTH_ENABLED`          | No                                                    | Whether to use AWS IAM auth for the S3 mirror instead of static credentials. Requires `AWS_REGION`.                        | `1` (enabled) or `0` (disabled)                      |
| `ENVIRONMENT`                             | No                                                    | The environment of your Hive app. (**Note:** This will be used for Sentry reporting.)                                      | `staging`                                            |
| `HEARTBEAT_ENDPOINT`                      | No                                                    | The endpoint for a heartbeat.                                                                                              | `http://127.0.0.1:6969/heartbeat`                    |
| `METRIC_ALERTS_HEARTBEAT_ENDPOINT`        | No                                                    | Endpoint pinged (`GET`) after every successful run of the per-minute metric alert evaluator.                               | `https://heartbeat.example.com/abc`                  |
| `SENTRY`                                  | No                                                    | Whether Sentry error reporting should be enabled.                                                                          | `1` (enabled) or `0` (disabled)                      |
| `SENTRY_DSN`                              | No                                                    | The DSN for reporting errors to Sentry.                                                                                    | `https://dooobars@o557896.ingest.sentry.io/12121212` |
| `PROMETHEUS_METRICS`                      | No                                                    | Whether Prometheus metrics should be enabled                                                                               | `1` (enabled) or `0` (disabled)                      |
| `PROMETHEUS_METRICS_LABEL_INSTANCE`       | No                                                    | The instance label added for the prometheus metrics.                                                                       | `emails`                                             |
| `PROMETHEUS_METRICS_PORT`                 | No                                                    | Port on which prometheus metrics are exposed                                                                               | Defaults to `10254`                                  |
| `LOG_LEVEL`                               | No                                                    | The verbosity of the service logs. One of `trace`, `debug`, `info`, `warn` ,`error`, `fatal` or `silent`                   | `info` (default)                                     |
| `OPENTELEMETRY_COLLECTOR_ENDPOINT`        | No                                                    | OpenTelemetry Collector endpoint. The expected traces transport is HTTP (port `4318`).                                     | `http://localhost:4318/v1/traces`                    |
| `REQUEST_BROKER`                          | No                                                    | Whether Request Broker should be enabled.                                                                                  | `1` (enabled) or `0` (disabled)                      |
| `REQUEST_BROKER_ENDPOINT`                 | No                                                    | The address                                                                                                                | `https://broker.worker.dev`                          |
| `REQUEST_BROKER_SIGNATURE`                | No                                                    | A secret signature needed to verify the request origin                                                                     | `hbsahdbzxch123`                                     |
| `REQUEST_LOGGING`                         | No                                                    | Log http requests                                                                                                          | `1` (enabled) or `0` (disabled)                      |
| `REDIS_HOST`                              | **Yes**                                               | The host of your redis instance.                                                                                           | `"127.0.0.1"`                                        |
| `REDIS_PORT`                              | **Yes**                                               | The port of your redis instance.                                                                                           | `6379`                                               |
| `REDIS_PASSWORD`                          | No                                                    | The password of your redis instance.                                                                                       | `"apollorocks"`                                      |
| `REDIS_TLS_ENABLED`                       | No                                                    | Enable TLS for redis connection (rediss://).                                                                               | `"0"`                                                |
| `REDIS_USERNAME`                          | No                                                    | The username for Redis Access Control List authentication.                                                                 | `"default"`                                          |
| `REDIS_CLUSTER_MODE_ENABLED`              | No                                                    | Enable Redis Cluster mode.                                                                                                 | `1` (enabled) or `0` (disabled)                      |
| `REDIS_AWS_IAM_AUTH_ENABLED`              | No                                                    | Enable AWS IAM authentication for Redis (requires `AWS_REGION`).                                                           | `1` (enabled) or `0` (disabled)                      |
| `REDIS_AWS_REGION`                        | No                                                    | AWS region for IAM auth. Falls back to `AWS_REGION`.                                                                       | `us-east-1`                                          |
| `REDIS_AWS_IAM_CACHE_NAME`                | No                                                    | ElastiCache cache name (required if `REDIS_AWS_IAM_AUTH_ENABLED` is `1`).                                                  | `my-cache`                                           |

## Postmark-compatible endpoint

If you can not use Postmark or SMTP, you can run your own HTTP service that accepts emails in the
Postmark format. Set `EMAIL_PROVIDER` to `postmark` and `EMAIL_PROVIDER_POSTMARK_ENDPOINT` to the
base URL of that service. Hive then sends every email to
`${EMAIL_PROVIDER_POSTMARK_ENDPOINT}/email`:

```http
POST /email
Content-Type: application/json
Accept: application/json
X-Postmark-Server-Token: <EMAIL_PROVIDER_POSTMARK_TOKEN>

{
  "From": "<EMAIL_FROM>",
  "To": "someone@example.com",
  "Subject": "...",
  "HtmlBody": "<p>...</p>",
  "MessageStream": "<EMAIL_PROVIDER_POSTMARK_MESSAGE_STREAM>"
}
```

Reply within 15 seconds. When the email is accepted, reply with status `200`:

```json
{ "MessageID": "b7bc2f4a-e38e-4336-af7d-e6c392c2f817", "ErrorCode": 0, "Message": "OK" }
```

When the email is refused, reply with status `422`:

```json
{ "ErrorCode": 406, "Message": "The recipient is inactive." }
```

Hive does not retry an email refused with the `ErrorCode` `300` (invalid email) or `406` (inactive
recipient). After any other failure it tries again, up to 5 attempts in total.
