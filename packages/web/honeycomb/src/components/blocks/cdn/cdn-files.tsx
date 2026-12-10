import type { ReactElement, ReactNode } from 'react';
import { Button, CodeBlock, type CodeBlockProps } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';
import { Block, type BlockProps } from '../block/block';
import { cdnStyles as styles } from './cdn.css';

export type CdnArtifact = {
  id: string;
  /** "Supergraph", "API schema". */
  name: string;
  /** What the file is for, or why this graph doesn't have it. */
  description: ReactNode;
  /** What comes after the graph's URL: "/supergraph". */
  path: string;
  /** Shows or hides an example of the file under the table: "Example", "Hide example". */
  example?: { label: string; onClick: () => void };
  /** Copies the file's whole URL. Leave it out for a file this graph doesn't have. */
  copy?: { label: string; onClick: () => void };
};

export type CdnFilesProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** How to fetch one of the files, as a command. */
  example: CodeBlockProps;
  artifacts: readonly CdnArtifact[];
  /** An artifact's example, under the table while it is shown. */
  artifactExample?: CodeBlockProps;
  labels: {
    /** The block's name: "Fetch a file". */
    title: string;
    columns: { artifact: string; description: string; path: string; actions: string };
  };
};

function ArtifactActions({ artifact }: { artifact: CdnArtifact }): ReactElement | null {
  if (!artifact.example && !artifact.copy) {
    return null;
  }
  return (
    <span className={styles.actions}>
      {artifact.example ? (
        <Button variant="ghost" size="sm" onClick={artifact.example.onClick}>
          {artifact.example.label}
        </Button>
      ) : null}
      {artifact.copy ? (
        <Button variant="ghost" size="sm" onClick={artifact.copy.onClick}>
          {artifact.copy.label}
        </Button>
      ) : null}
    </span>
  );
}

function columns(labels: CdnFilesProps['labels']['columns']): TableColumn<CdnArtifact>[] {
  return [
    { key: 'name', header: labels.artifact, width: 130, font: 'interface', value: row => row.name },
    {
      key: 'description',
      header: labels.description,
      kind: 'custom',
      render: row => <span className={styles.noteText}>{row.description}</span>,
    },
    {
      key: 'path',
      header: labels.path,
      width: 130,
      font: 'code',
      tone: 'secondary',
      value: row => row.path,
    },
    {
      key: 'actions',
      header: labels.actions,
      width: 190,
      align: 'end',
      kind: 'custom',
      interactive: true,
      render: row => <ArtifactActions artifact={row} />,
    },
  ];
}

/**
 * Figma's Fetch a file block: one command as an example, then every file a graph has on the CDN
 * with its path and a button that copies its URL.
 */
export function CdnFiles({
  example,
  artifacts,
  artifactExample,
  labels,
  variant = 'open',
  ...style
}: CdnFilesProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.title}>
      <div className={styles.content}>
        <CodeBlock {...example} />
        <Table
          label={labels.title}
          density="comfortable"
          columns={columns(labels.columns)}
          rows={artifacts}
          rowKey={row => row.id}
        />
        {artifactExample ? <CodeBlock {...artifactExample} /> : null}
      </div>
    </Block>
  );
}
