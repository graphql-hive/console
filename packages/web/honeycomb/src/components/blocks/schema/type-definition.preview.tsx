import { createPreview, type NavPath } from 'react-foundry';
import { federationTableLabels, typePages, typePageText } from '../../../fixtures/schema-types';
import { Block } from '../block/block';
import { FederationTable } from './federation-table';
import { TypeDefinition } from './type-definition';
import { typePagePreviewStyles as styles } from './type-page.preview.css';

export const nav: NavPath = 'Blocks/TypeDefinition';

const user = typePages.User!;

/** Figma's TypeDefinition: the type's SDL, with a link to the SDL view. */
export const Playground = createPreview({
  render: () => (
    <div className={styles.content}>
      <TypeDefinition
        label={typePageText.definition}
        code={user.sdl}
        link={{ href: '#sdl', children: typePageText.viewInSdl }}
      />
    </div>
  ),
});

/** The table of Figma's User in the federation block: each subgraph's @key in plain words. */
export const Federation = createPreview({
  render: () => (
    <div className={styles.content}>
      <Block label={typePageText.federation(user.name)}>
        <FederationTable
          labels={federationTableLabels(typePageText.federation(user.name))}
          rows={user.federation!}
        />
      </Block>
    </div>
  ),
});
