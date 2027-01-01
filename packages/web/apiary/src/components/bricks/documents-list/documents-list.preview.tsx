import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider } from '../../../state';
import { LOCAL_ENDPOINT } from '../../../store';
import { demoCollections, demoOperation, demoSchema, demoSearch } from '../../../testing/demo';
import { useKeptCollections } from '../../../testing/kept-collections';
import { DocumentsList } from './documents-list';

export const nav: NavPath = 'Bricks/Documents List';

const collection = demoCollections[0];
const operations = collection?.operations ?? [];

// Three documents: two opened from a collection, the second with a change that is not saved, and a
// new one. Rename and close show on a hovered or focused row; closing the changed one asks first.
const Listed = () => {
  const kept = useKeptCollections(demoCollections);
  return (
    <div style={{ width: 320 }}>
      <ApiaryProvider
        connection={{ endpoint: LOCAL_ENDPOINT, schema: demoSchema }}
        data={{ collections: kept }}
        defaults={{
          documents: [
            {
              id: 'document-1',
              title: operations[0]?.name,
              query: demoOperation.query,
              variables: demoOperation.variables ?? '',
              headers: [],
              extensions: '',
              savedCopy: collection && {
                collectionId: collection.id,
                operationId: operations[0]?.id,
                query: demoOperation.query,
                variables: demoOperation.variables ?? '',
                headers: [],
                extensions: '',
              },
            },
            {
              id: 'document-2',
              title: operations[1]?.name,
              query: `${demoSearch.query}\n# changed`,
              variables: demoSearch.variables ?? '',
              headers: [],
              extensions: '',
              savedCopy: collection && {
                collectionId: collection.id,
                operationId: operations[1]?.id,
                query: demoSearch.query,
                variables: demoSearch.variables ?? '',
                headers: [],
                extensions: '',
              },
            },
            { id: 'document-3', query: '', variables: '', headers: [], extensions: '' },
          ],
        }}
      >
        <DocumentsList />
      </ApiaryProvider>
    </div>
  );
};

export const Example = createPreview(() => <Listed />);
