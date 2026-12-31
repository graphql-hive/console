import type { ReactElement } from 'react';
import {
  DataBlock,
  type DataBlockLabels,
  type DataBlockOptions,
  type DataBlockState,
} from '../block/data-block';
import { CodeExcerpt } from '../code-excerpt/code-excerpt';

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
  /** Numbers the lines, as a trace's operation does. */
  lineNumbers?: boolean;
  labels: OperationBlockLabels;
};

/** Figma's Block / Insights / Operation: an operation's text in a CodeExcerpt. */
export function OperationBlock({
  state = 'populated',
  body,
  meta,
  lineNumbers,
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
      <CodeExcerpt code={body} lineNumbers={lineNumbers} />
    </DataBlock>
  );
}
