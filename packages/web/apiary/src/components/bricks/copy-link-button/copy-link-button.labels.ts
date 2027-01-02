export type CopyLinkButtonLabels = {
  copyLink: string;
  /** The menu entry for a link that also carries the document's headers. */
  copyLinkWithHeaders: string;
  /** Under that entry. */
  withHeadersNote: string;
  /** The toast once a link is on the clipboard. */
  copied: string;
  copyFailed: string;
  /** Over Copy link, disabled, when the link would be longer than a link can safely be. */
  tooLong: string;
};

export const defaultCopyLinkButtonLabels: CopyLinkButtonLabels = {
  copyLink: 'Copy link',
  copyLinkWithHeaders: 'Copy link with headers',
  withHeadersNote: 'Anyone with the link can read the headers',
  copied: 'Link copied',
  copyFailed: 'Could not copy to the clipboard.',
  tooLong: 'This operation is too long to share as a link.',
};
