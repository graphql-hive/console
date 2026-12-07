import * as k8s from '@pulumi/kubernetes';
import { Output } from '@pulumi/pulumi';

/**
 * Pulumi auto-generates the Secret names, so that a data change replaces the Secret and rolls
 * the pods that use it. This label is a stable handle for tools outside the Pulumi program,
 * e.g. one-off jobs: `kubectl get secret -l graphql-hive.com/secret=postgres`.
 */
export const SERVICE_SECRET_LABEL = 'graphql-hive.com/secret';

export class ServiceSecret<T extends Record<string, string | Output<string>>> {
  public record: k8s.core.v1.Secret;
  public raw: T;

  constructor(
    protected name: string,
    protected data: T,
  ) {
    this.raw = data;
    this.record = new k8s.core.v1.Secret(this.name, {
      metadata: {
        labels: { [SERVICE_SECRET_LABEL]: this.name },
      },
      stringData: this.data,
      type: 'Opaque',
    });
  }
}
