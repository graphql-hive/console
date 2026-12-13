import { Button, Tooltip } from '@graphql-hive/honeycomb-primitives';
import { sharedStyles } from './shared.css';

export type ResponseHeaderProps = {
  onCopy?: () => void;
};

export const ResponseHeader = ({ onCopy }: ResponseHeaderProps) => {
  return (
    <div className={sharedStyles.container}>
      <div className={sharedStyles.left}>
        <div className={sharedStyles.title}>Response</div>
      </div>
      <div className={sharedStyles.right}>
        <Tooltip content="Copy response" side="bottom">
          <Button
            iconOnly
            variant="ghost"
            size="xs"
            icon="copy"
            label="Copy response"
            onClick={onCopy}
          />
        </Tooltip>
      </div>
    </div>
  );
};
