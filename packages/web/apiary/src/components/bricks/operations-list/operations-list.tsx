import { useMemo, useState } from 'react';
import { SearchField } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { documentOperations, type DocumentOperation } from './document-operations';
import { operationsListStyles as styles } from './operations-list.css';

const OperationsListItem = ({
  operation,
  onOpen,
}: {
  operation: DocumentOperation;
  onOpen: () => void;
}) => (
  <button type="button" className={styles.row} onClick={onOpen}>
    <span className={styles.name}>{operation.name ?? 'Untitled'}</span>
    <span className={styles.kind}>{operation.kind}</span>
  </button>
);

/**
 * The operations to hand: a search, then the operations written in the open document. Picking one
 * puts the caret in it, which makes it the one Run runs. `onPick` is for a host that shows the list
 * in something that should then close.
 */
export const OperationsList = ({ onPick }: { onPick?: () => void }) => {
  const query = useAppStore.use.query();
  const revealAt = useAppStore.use.revealAt();
  const instanceAttr = useInstanceAttr();
  const [term, setTerm] = useState('');

  const operations = useMemo(() => documentOperations(query), [query]);
  const wanted = term.trim().toLowerCase();
  const shown = wanted
    ? operations.filter(operation => (operation.name ?? 'untitled').toLowerCase().includes(wanted))
    : operations;

  return (
    <div {...instanceAttr} className={styles.container}>
      <div className={styles.search}>
        <SearchField
          variant="plain"
          label="Search operations"
          clearLabel="Clear search"
          placeholder="Search operations"
          value={term}
          onValueChange={setTerm}
        />
      </div>
      <div className={styles.section}>In this document</div>
      {shown.length === 0 ? (
        <div className={styles.message}>
          {operations.length === 0
            ? 'No operations yet. Write one in the editor.'
            : 'No operation matches.'}
        </div>
      ) : (
        shown.map(operation => (
          <OperationsListItem
            key={operation.offset}
            operation={operation}
            onOpen={() => {
              revealAt(operation.offset);
              onPick?.();
            }}
          />
        ))
      )}
    </div>
  );
};
