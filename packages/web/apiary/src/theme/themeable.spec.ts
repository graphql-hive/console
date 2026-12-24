import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = join(import.meta.dirname, '..');

// Styles, and the CodeMirror themes, which are styles written as extensions.
const isStyleFile = (name: string) => name.endsWith('.css.ts') || /theme\.ts$/.test(name);

const styleFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return styleFiles(path);
    return isStyleFile(entry.name) ? [path] : [];
  });

const color = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(|\bcolor\(\s*display-p3/i;

describe('themeable styles', () => {
  // A color written into a style cannot be changed by a host. Every color is a token variable.
  it('take every color from a token variable', () => {
    const files = styleFiles(source);
    expect(files.length).toBeGreaterThan(20);

    const written = files.flatMap(file =>
      readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line, index) =>
          color.test(line) ? [`${file.slice(source.length)}:${index + 1} ${line.trim()}`] : [],
        ),
    );

    expect(written).toEqual([]);
  });
});
