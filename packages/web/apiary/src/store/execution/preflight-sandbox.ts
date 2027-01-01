/**
 * Runs inside the sandboxed frame: starts the worker and relays messages. Kept the same, byte for
 * byte, as the laboratory's `PREFLIGHT_SANDBOX_BOOTSTRAP`, because a page with a CSP allows it by
 * hash (`deployment/services/cloudflare-security.ts`) and one hash then covers both Labs.
 * `preflight-sandbox.spec.ts` fails when it drifts.
 *
 * The worker loads from a `data:` URL because Chromium does not treat an opaque origin's `blob:`
 * worker as a secure context, which would take `crypto.subtle` away from scripts.
 */
export const PREFLIGHT_SANDBOX_BOOTSTRAP = `addEventListener('message', function (event) {
  var port = event.ports[0];
  try {
    var worker = new Worker('data:text/javascript;charset=utf-8,' + encodeURIComponent(event.data));
    worker.onmessage = function (message) { port.postMessage({ kind: 'message', data: message.data }); };
    worker.onerror = function (error) { port.postMessage({ kind: 'error', message: error.message }); };
    port.onmessage = function (message) { worker.postMessage(message.data); };
    port.postMessage({ kind: 'ready' });
  } catch (error) {
    port.postMessage({ kind: 'error', message: String(error) });
  }
}, { once: true });`;

/** How long the frame may take to report in before the run fails. */
export const PREFLIGHT_SANDBOX_START_TIMEOUT = 10_000;

/** The part of `Worker` a preflight run needs. */
export interface PreflightSandbox {
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((error: { message: string }) => void) | null;
  postMessage: (data: unknown) => void;
  terminate: () => void;
}

/**
 * Starts a worker on an opaque origin. A worker created by the page itself shares the page's
 * origin, and with it the viewer's session, IndexedDB and every same-origin API; hiding globals
 * from the script does not change that. `allow-same-origin` must never be added here.
 */
export function createPreflightSandbox(source: string): PreflightSandbox {
  const frame = document.createElement('iframe');
  const { port1: port, port2: framePort } = new MessageChannel();

  const sandbox: PreflightSandbox = {
    onmessage: null,
    onerror: null,
    // Queued by the port until the frame has started its worker.
    postMessage: data => port.postMessage(data),
    terminate: () => {
      clearTimeout(startTimeout);
      port.close();
      // Removing the frame destroys its document, which terminates the worker it owns.
      frame.remove();
    },
  };

  const startTimeout = setTimeout(() => {
    sandbox.onerror?.({
      message:
        'The preflight sandbox did not start. If this page sets a Content-Security-Policy, it has to allow the sandbox.',
    });
  }, PREFLIGHT_SANDBOX_START_TIMEOUT);

  port.onmessage = ({ data }) => {
    if (data.kind === 'ready') {
      clearTimeout(startTimeout);
    } else if (data.kind === 'message') {
      sandbox.onmessage?.({ data: data.data });
    } else if (data.kind === 'error') {
      sandbox.onerror?.({ message: data.message || 'The preflight worker failed.' });
    }
  };

  frame.setAttribute('sandbox', 'allow-scripts');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.display = 'none';
  frame.srcdoc = `<!doctype html><script>${PREFLIGHT_SANDBOX_BOOTSTRAP}</script>`;
  frame.addEventListener(
    'load',
    () => {
      // An opaque origin can only be addressed as '*'. The window is the frame created above.
      frame.contentWindow?.postMessage(source, '*', [framePort]);
    },
    { once: true },
  );
  document.body.append(frame);

  return sandbox;
}
