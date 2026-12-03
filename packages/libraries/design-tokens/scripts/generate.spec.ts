import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { generate, ROOT } from './generate';

type Json = { [key: string]: unknown };

function flatten(tree: Json, prefix: string[] = [], out = new Map<string, Json>()) {
  for (const [name, node] of Object.entries(tree)) {
    if (name.startsWith('$') && name !== '$root') {
      continue;
    }
    const child = node as Json;
    if ('$value' in child) {
      out.set([...prefix, name].join('.'), child);
    } else {
      flatten(child, [...prefix, name], out);
    }
  }
  return out;
}

describe('design tokens', () => {
  it('the committed files are what the generator produces', async () => {
    for (const [file, content] of await generate()) {
      expect(await readFile(path.join(ROOT, file), 'utf8'), file).toBe(content);
    }
  });

  it('light and dark define the same tokens, and every alias resolves in both', async () => {
    const files = await generate();
    const read = (name: string) => JSON.parse(files.get(`tokens/${name}.tokens.json`)!) as Json;
    const base = ['palette', 'layout', 'type', 'shadow'].flatMap(name => [...flatten(read(name))]);
    const light = flatten(read('color.light'));
    const dark = flatten(read('color.dark'));

    expect([...dark.keys()]).toEqual([...light.keys()]);

    for (const theme of [light, dark]) {
      const all = new Map([...base, ...theme]);
      const dangling = [...all].flatMap(([name, token]) =>
        [...JSON.stringify(token.$value).matchAll(/\{([^}"]+)\}/g)]
          .filter(match => !all.has(match[1]))
          .map(match => `${name} -> ${match[1]}`),
      );
      expect(dangling).toEqual([]);
    }
  });
});
