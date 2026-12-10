import type { ReactElement } from 'react';
import type { LinkProps } from '@graphql-hive/honeycomb-primitives';
import { Block } from '../block/block';
import { CodeExcerpt } from '../code-excerpt/code-excerpt';

export type TypeDefinitionProps = {
  /** The block's name: "Definition". */
  label: string;
  /** The type as the schema writes it. */
  code: string;
  /** To the same type in the SDL view. */
  link?: LinkProps;
};

/** Figma's TypeDefinition: the type's SDL on its page. */
export function TypeDefinition({ label, code, link }: TypeDefinitionProps): ReactElement {
  return (
    <Block label={label} link={link}>
      <CodeExcerpt code={code} />
    </Block>
  );
}
