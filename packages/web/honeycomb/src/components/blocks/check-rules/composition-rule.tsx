import type { ReactElement, ReactNode } from 'react';
import type { LinkProps } from '@graphql-hive/honeycomb-primitives';
import { Stack } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { checkRulesStyles as styles } from './check-rules.css';

export type CompositionRuleRow = {
  /** "Composes on", "Next version". */
  label: string;
  /** The composition library's version: "0.27.1". */
  version: string;
  /** What that means for this target: "Composition 1, the project default". */
  text: ReactNode;
};

export type CompositionRuleProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels' | 'loading'
> & {
  rows: readonly CompositionRuleRow[];
  /** To where composition is set: "Project composition". */
  link?: LinkProps;
  labels: {
    /** The block's name: "Composition". */
    title: string;
  };
};

function CompositionRuleItem({ label, version, text }: CompositionRuleRow): ReactElement {
  return (
    <div className={styles.compositionRow}>
      <dt className={styles.compositionLabel}>{label}</dt>
      <dd className={styles.compositionRow}>
        <span className={styles.compositionVersion}>{version}</span>
        <span className={styles.compositionText}>{text}</span>
      </dd>
    </div>
  );
}

/**
 * Figma's Composition block on Check rules: the version a target's checks compose on and the one
 * coming next. It is read only here; the link goes to where composition is set.
 */
export function CompositionRule({
  rows,
  link,
  labels,
  ...block
}: CompositionRuleProps): ReactElement {
  return (
    <Block {...block} label={labels.title} link={link}>
      <Stack gap={1} render={<dl />}>
        {rows.map(row => (
          <CompositionRuleItem key={row.label} {...row} />
        ))}
      </Stack>
    </Block>
  );
}
