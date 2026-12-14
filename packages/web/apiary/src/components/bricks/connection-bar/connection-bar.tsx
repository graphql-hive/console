import { Button, Input, Popover, Tooltip } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import type { SchemaStatus } from '../../../store';
import { scope } from '../../../theme/scope';
import { HeadersEditor } from '../headers-editor/headers-editor';
import { connectionBarStyles as styles } from './connection-bar.css';

const STATUS_LABEL: Record<SchemaStatus, string> = {
  idle: 'Not connected',
  connecting: 'Connecting…',
  connected: 'Connected',
  error: 'Connection failed',
};

/**
 * Lets a user point the IDE at a GraphQL endpoint: type a URL, optionally set
 * headers, and connect. Connecting introspects the endpoint and loads its schema
 * into shared state, which the editor and schema tree read back.
 */
export const ConnectionBar = () => {
  const endpoint = useAppStore.use.endpoint();
  const setEndpoint = useAppStore.use.setEndpoint();
  const connect = useAppStore.use.connect();
  const schemaStatus = useAppStore.use.schemaStatus();
  const schemaError = useAppStore.use.schemaError();

  const status = (
    <span className={styles.status}>
      <span className={styles.statusDot({ tone: schemaStatus })} />
      {STATUS_LABEL[schemaStatus]}
    </span>
  );

  const instanceAttr = useInstanceAttr();

  return (
    <div {...instanceAttr} className={styles.container}>
      <div className={styles.endpoint}>
        <Input
          name="graphql-endpoint"
          aria-label="GraphQL endpoint"
          autoComplete="off"
          placeholder="https://example.com/graphql"
          value={endpoint}
          onChange={e => setEndpoint(e.target.value)}
        />
      </div>

      <div className={styles.actions}>
        <Popover
          label="Headers"
          align="end"
          trigger={<Button iconOnly variant="ghost" size="sm" icon="gear" label="Edit headers" />}
        >
          {/* The popover is portaled out of the bar, so it carries the scope itself. */}
          <div {...scope}>
            <HeadersEditor />
          </div>
        </Popover>

        <Button
          size="sm"
          aria-label="Connect to endpoint"
          disabled={schemaStatus === 'connecting'}
          onClick={() => void connect()}
        >
          Connect
        </Button>

        {schemaStatus === 'error' && schemaError ? (
          <Tooltip content={schemaError} side="bottom">
            {status}
          </Tooltip>
        ) : (
          status
        )}
      </div>
    </div>
  );
};
