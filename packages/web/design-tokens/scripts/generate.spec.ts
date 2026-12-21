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

  it('every theme and scheme defines the same colors', async () => {
    const files = await generate();
    const colors = [...files].filter(([file]) => /^tokens\/color\..+\.tokens\.json$/.test(file));
    const keys = (content: string) => [...flatten(JSON.parse(content) as Json).keys()];

    expect(colors.length).toBe(8);
    for (const [file, content] of colors) {
      expect(keys(content), file).toEqual(keys(files.get('tokens/color.light.tokens.json')!));
    }
  });
});
