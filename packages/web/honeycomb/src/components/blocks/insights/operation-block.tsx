import type { ReactElement } from 'react';
import { Editor } from '@graphql-hive/apiary/components';
import {
  DataBlock,
  type DataBlockLabels,
  type DataBlockOptions,
  type DataBlockState,
} from '../block/data-block';

export type OperationBlockLabels = DataBlockLabels & {
  /** The block's name: "Operation". */
  title: string;
};

export type OperationBlockProps = DataBlockOptions & {
  state?: DataBlockState;
  /** The operation's text. */
  body: string;
  /** What kind it is and how long, after the name: "query · 12 lines". */
  meta?: string;
  labels: OperationBlockLabels;
};

/** Figma's Block / Insights / Operation: an operation's text, read-only, in Apiary's editor. */
export function OperationBlock({
  state = 'populated',
  body,
  meta,
  labels,
  variant = 'tray',
  ...frame
}: OperationBlockProps): ReactElement {
  return (
    <DataBlock
      {...frame}
      variant={variant}
      label={labels.title}
      meta={meta}
      state={state}
      labels={labels}
    >
      <Editor language="graphql" value={body} readOnly height="auto" />
    </DataBlock>
  );
}
