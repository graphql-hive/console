import type { ReactElement, ReactNode } from 'react';
import { Stack } from '@graphql-hive/honeycomb-primitives';
import { Table } from '../../data/table/table';
import { Block, type BlockProps } from '../block/block';
import { compositionStyles as styles } from './composition.css';

export type LocalCompositionRow = {
  /** The CLI versions: "0.68.8 and later". */
  cli: string;
  /** What those versions compose on: "Composition 2". */
  composesOn: string;
  /** The targets that compose on the same version: "all targets", "development, staging". */
  sameAs: string;
};

export type LocalCompositionProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  state?: 'default' | 'loading';
  /** How `hive dev` composes next to this project's settings. */
  description: ReactNode;
  /** Which CLI versions compose on what. Left out for a method the CLI doesn't compose with. */
  rows?: readonly LocalCompositionRow[];
  labels: {
    /** The block's name: "Local composition". */
    title: string;
    columns: { cli: string; composesOn: string; sameAs: string };
  };
};

/**
 * Figma's LocalComposition: what `hive dev` composes with on a developer's machine, and which
 * targets that matches.
 */
export function LocalComposition({
  state = 'default',
  description,
  rows,
  labels,
  variant = 'tray',
  ...style
}: LocalCompositionProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.title} loading={state === 'loading'}>
      <Stack gap={3}>
        <p className={styles.text}>{description}</p>
        {rows ? (
          <Table
            label={labels.title}
            density="comfortable"
            columns={[
              {
                key: 'cli',
                header: labels.columns.cli,
                width: 240,
                font: 'code',
                value: row => row.cli,
              },
              {
                key: 'composesOn',
                header: labels.columns.composesOn,
                width: 164,
                font: 'interface',
                tone: 'secondary',
                value: row => row.composesOn,
              },
              {
                key: 'sameAs',
                header: labels.columns.sameAs,
                font: 'interface',
                tone: 'secondary',
                value: row => row.sameAs,
              },
            ]}
            rows={rows}
            rowKey={row => row.cli}
          />
        ) : null}
      </Stack>
    </Block>
  );
}
