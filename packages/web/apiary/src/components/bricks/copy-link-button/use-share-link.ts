import { useEffect, useRef, useState } from 'react';
import { useLatest } from '@graphql-hive/honeycomb-primitives/hooks/use-latest';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick } from '../../../state';
import { useNotify } from '../../../state/notify-context';
import { encodeSharedOperation, SHARE_LINK_MAX_LENGTH, type SharedOperation } from '../../../store';

export type UseShareLinkOptions = {
  /** The full link for a share payload, in the host's own URL scheme. */
  url: (payload: string) => string;
  /** Also builds a link that carries the document's own headers. */
  headers?: boolean;
};

export type UseShareLinkResult = {
  /** Whether the link is longer than `SHARE_LINK_MAX_LENGTH`, so Copy link is off. */
  tooLong: boolean;
  /** Whether the link with headers is too long. */
  withHeadersTooLong: boolean;
  /** Whether the document has headers a link could carry, with `headers` on. */
  hasHeaders: boolean;
  /** Copies the link and says so in a toast. Rejects when nothing was copied. */
  copy: (withHeaders?: boolean) => Promise<void>;
};

type Links = { plain: string; withHeaders?: string };

// Long enough that typing doesn't compress on every key, short enough that a click rarely waits.
const BUILD_DELAY_MS = 150;

/**
 * The link to the document on screen. It is rebuilt shortly after each change, so a click can copy
 * at once: Safari only lets the clipboard be written during the click itself.
 */
export const useShareLink = ({ url, headers = false }: UseShareLinkOptions): UseShareLinkResult => {
  const labels = useLabels('copyLinkButton');
  const notify = useNotify();
  const {
    query,
    variables,
    extensions,
    headers: pairs,
    documents,
    activeDocumentId,
  } = useAppPick('query', 'variables', 'extensions', 'headers', 'documents', 'activeDocumentId');
  const title = documents.find(document => document.id === activeDocumentId)?.title;
  const operation: SharedOperation = { query, variables, extensions, headers: pairs, title };
  const key = JSON.stringify([query, variables, extensions, headers && pairs, title, headers]);
  const latest = useLatest({ operation, key, url, headers });
  const built = useRef<{ key: string; links: Links }>(undefined);
  const pending = useRef<{ key: string; links: Promise<Links> }>(undefined);
  const [links, setLinks] = useState<Links>();

  const build = () => {
    const current = latest.current;
    if (pending.current?.key === current.key) return pending.current.links;
    const links = (async () => {
      const plain = current.url(await encodeSharedOperation(current.operation));
      const withHeaders = current.headers
        ? current.url(await encodeSharedOperation(current.operation, { headers: true }))
        : undefined;
      return { plain, withHeaders };
    })();
    pending.current = { key: current.key, links };
    void links.then(done => {
      if (pending.current?.links === links) built.current = { key: current.key, links: done };
    });
    return links;
  };

  useEffect(() => {
    let live = true;
    const timer = setTimeout(
      () => {
        void build().then(done => {
          if (live) setLinks(done);
        });
      },
      built.current ? BUILD_DELAY_MS : 0,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // oxlint-disable-next-line react/exhaustive-deps -- `key` stands for everything the link is built from
  }, [key]);

  const write = (chosen: Links, withHeaders: boolean) => {
    const link = withHeaders ? chosen.withHeaders : chosen.plain;
    const { clipboard } = navigator as { clipboard?: Clipboard };
    const failed = () => {
      notify({ tone: 'danger', title: labels.copyFailed });
      return Promise.reject(new Error('Nothing was copied'));
    };
    if (!link || link.length > SHARE_LINK_MAX_LENGTH || !clipboard) return failed();
    return Promise.resolve(clipboard.writeText(link)).then(
      () => notify({ tone: 'success', title: labels.copied }),
      failed,
    );
  };

  const copy = (withHeaders = false) => {
    const ready = built.current;
    // Written in the click itself when the link is built, as Safari asks.
    if (ready?.key === latest.current.key) return write(ready.links, withHeaders);
    return build().then(done => write(done, withHeaders));
  };

  return {
    tooLong: links !== undefined && links.plain.length > SHARE_LINK_MAX_LENGTH,
    withHeadersTooLong:
      links?.withHeaders !== undefined && links.withHeaders.length > SHARE_LINK_MAX_LENGTH,
    hasHeaders: headers && pairs.some(pair => pair.name.trim()),
    copy,
  };
};
