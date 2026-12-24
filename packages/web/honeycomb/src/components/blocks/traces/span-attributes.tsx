import type { ReactElement } from 'react';
import { Block, type BlockProps } from '../block/block';
import { tracesStyles as styles } from './traces.css';

export type SpanAttribute = {
  /** The attribute's name: "http.status_code". */
  name: string;
  value: string;
};

export type SpanAttributesProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  /** The attributes, top to bottom. Their count goes after the block's name. */
  attributes: readonly SpanAttribute[];
  labels: {
    /** The block's name: "Attributes". */
    title: string;
  };
};

function SpanAttributeItem({ name, value }: SpanAttribute): ReactElement {
  return (
    <div className={styles.attribute}>
      <dt className={styles.attributeKey}>{name}</dt>
      <dd className={styles.attributeValue}>{value}</dd>
    </div>
  );
}

/** A span's attributes, each Figma's SpanAttribute: a name over its value. */
export function SpanAttributes({
  attributes,
  labels,
  variant = 'tray',
  ...style
}: SpanAttributesProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.title} count={attributes.length}>
      <dl className={styles.attributes}>
        {attributes.map(attribute => (
          <SpanAttributeItem key={attribute.name} {...attribute} />
        ))}
      </dl>
    </Block>
  );
}
