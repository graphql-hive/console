import type { ReactElement } from 'react';
import {
  CodeBlock,
  Link,
  SegmentedControl,
  type CodeBlockProps,
  type LinkAction,
} from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { cdnStyles as styles } from './cdn.css';

export type CdnConnectProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** The gateways there is a command for. */
  gateways: readonly { value: string; label: string }[];
  gateway: string;
  onGatewayChange: (gateway: string) => void;
  /** The command that starts the picked gateway on this graph. */
  command: CodeBlockProps;
  /** The picked gateway's own docs. */
  docs: LinkAction;
  labels: {
    /** The block's name: "Connect a gateway". */
    title: string;
    /** Names the gateway switch for assistive technology. */
    gateways: string;
  };
};

/** Figma's Connect a gateway block: the command that points a gateway at a graph on the CDN. */
export function CdnConnect({
  gateways,
  gateway,
  onGatewayChange,
  command,
  docs,
  labels,
  variant = 'open',
  ...style
}: CdnConnectProps): ReactElement {
  const { label: docsLabel, ...docsProps } = docs;
  return (
    <Block {...style} variant={variant} label={labels.title}>
      <div className={styles.content}>
        <span className={styles.start}>
          <SegmentedControl
            size="sm"
            aria-label={labels.gateways}
            value={gateway}
            onValueChange={onGatewayChange}
            options={gateways}
          />
        </span>
        <CodeBlock {...command} />
        <span className={styles.start}>
          <Link kind="external" target="_blank" rel="noreferrer" {...docsProps}>
            {docsLabel}
          </Link>
        </span>
      </div>
    </Block>
  );
}
