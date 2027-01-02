import { useId } from 'react';
import { Button, Menu, Tooltip } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import type { CopyLinkButtonLabels } from './copy-link-button.labels';
import { useShareLink, type UseShareLinkOptions } from './use-share-link';

export type CopyLinkButtonProps = UseShareLinkOptions & {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<CopyLinkButtonLabels>;
};

/**
 * Copies a link to the document on screen, for a page where Lab is the whole UI: put it in LabBar's
 * `end`. With `headers` and a document that has some, it asks whether the link carries them.
 */
export const CopyLinkButton = ({ url, headers, labels: own }: CopyLinkButtonProps) => {
  const labels = useLabels('copyLinkButton', own);
  const { tooLong, withHeadersTooLong, hasHeaders, copy } = useShareLink({ url, headers });
  const reasonId = useId();
  const swallow = () => undefined;

  if (tooLong) {
    return (
      <Tooltip content={labels.tooLong}>
        <span>
          <Button
            iconOnly
            variant="ghost"
            size="sm"
            icon="link"
            label={labels.copyLink}
            tooltip={false}
            disabled
            focusableWhenDisabled
            aria-describedby={reasonId}
          />
          {/* The tip only shows on hover, so the reason is also the button's description. */}
          <span id={reasonId} hidden>
            {labels.tooLong}
          </span>
        </span>
      </Tooltip>
    );
  }

  if (!hasHeaders) {
    return (
      <Button
        iconOnly
        variant="ghost"
        size="sm"
        icon="link"
        label={labels.copyLink}
        onClick={() => void copy().catch(swallow)}
      />
    );
  }

  return (
    <Menu
      align="end"
      trigger={<Button iconOnly variant="ghost" size="sm" icon="link" label={labels.copyLink} />}
      items={[
        { label: labels.copyLink, onSelect: () => void copy().catch(swallow) },
        {
          label: labels.copyLinkWithHeaders,
          subtitle: withHeadersTooLong ? labels.tooLong : labels.withHeadersNote,
          disabled: withHeadersTooLong,
          onSelect: () => void copy(true).catch(swallow),
        },
      ]}
    />
  );
};
