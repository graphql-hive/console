import { createPreview, type NavPath } from 'react-foundry';
import { CopyButton } from '@graphql-hive/honeycomb-primitives';
import { Row } from '../../layouts/row/row';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/CopyButton';

const copy = () => undefined;
const refuse = () => Promise.reject(new Error('No clipboard'));

export const Kinds = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={2}>
      <CopyButton iconOnly icon="link" label="Copy link" copiedLabel="Link copied" onCopy={copy} />
      <CopyButton label="Copy SDL" copiedLabel="Copied" onCopy={copy} />
      <CopyButton
        variant="secondary"
        icon="copy"
        label="Copy token"
        copiedLabel="Copied"
        onCopy={copy}
      />
    </Row>
  </div>
));

export const States = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Row gap={2}>
      <CopyButton label="Copy SDL" copiedLabel="Copied" onCopy={copy} disabled />
      <CopyButton label="Clipboard refused" copiedLabel="Copied" onCopy={refuse} />
    </Row>
  </div>
));
