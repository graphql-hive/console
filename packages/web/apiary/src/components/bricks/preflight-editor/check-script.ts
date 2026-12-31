import { javascriptLanguage } from '@codemirror/lang-javascript';
import type { Problem } from '../sdl-shared/diagnostics';

// Compiling a function does not run it. The script is wrapped as the sandbox wraps it, so top-level
// await is allowed here too. A page that forbids eval gets no message, only the place.
const compileError = (script: string): string | undefined => {
  try {
    const AsyncFunction = (async () => {}).constructor as new (...args: string[]) => unknown;
    new AsyncFunction('lab', `with(lab){\n${script}\n}`);
    return undefined;
  } catch (error) {
    return error instanceof SyntaxError ? error.message : undefined;
  }
};

/** The first place a preflight script does not parse, with the browser's own words for it. */
export const checkScript = (script: string, syntaxError: string): Problem[] => {
  let at: { from: number; to: number } | undefined;
  javascriptLanguage.parser.parse(script).iterate({
    enter: node => {
      if (at) return false;
      if (node.type.isError) at = { from: node.from, to: node.to };
      return undefined;
    },
  });

  const message = compileError(script);
  if (!at && message === undefined) return [];

  const from = Math.min(at?.from ?? script.length, Math.max(script.length - 1, 0));
  const to = Math.max(at?.to ?? script.length, from + 1);
  return [{ severity: 'error', message: message ?? syntaxError, from, to }];
};
