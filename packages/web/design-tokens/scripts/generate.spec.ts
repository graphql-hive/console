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

type Color = { hex: string; alpha?: number };

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map(at => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map(channel => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string) {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter! + 0.05) / (darker! + 0.05);
}

const TEXT_MINIMUM = 4.5;
const FOCUS_RING_MINIMUM = 3;

const contrastPairs: [foreground: string, background: string, minimum: number][] = [
  ...['primary', 'secondary', 'tertiary'].flatMap(text =>
    ['canvas', 'surface', 'hover'].map(
      bg => [`text.${text}`, `bg.${bg}`, TEXT_MINIMUM] as [string, string, number],
    ),
  ),
  ...['primary', 'primary-hover', 'primary-pressed'].map(
    fill => ['on.primary', `fill.${fill}`, TEXT_MINIMUM] as [string, string, number],
  ),
  ...['comment', 'function', 'keyword', 'number', 'punctuation', 'string', 'type'].map(
    syntax => [`syntax.${syntax}`, 'bg.surface', TEXT_MINIMUM] as [string, string, number],
  ),
  ['focus.ring', 'bg.canvas', FOCUS_RING_MINIMUM],
];

// Pairs under the minimum today. Fix the value in Figma, regenerate, then delete the line here.
const knownContrastFailures = [
  'blueprint-dark: text.secondary on bg.hover',
  'blueprint-dark: text.tertiary on bg.hover',
  'blueprint-dark: text.tertiary on bg.surface',
  'blueprint-light: on.primary on fill.primary-pressed',
  'computing-dark: syntax.comment on bg.surface',
  'computing-dark: text.tertiary on bg.hover',
  'computing-dark: text.tertiary on bg.surface',
  'computing-light: syntax.number on bg.surface',
  'dark: syntax.comment on bg.surface',
  'synthwave-dark: syntax.comment on bg.surface',
  'synthwave-light: focus.ring on bg.canvas',
  'synthwave-light: on.primary on fill.primary-pressed',
];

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

  it('text, syntax and focus colors meet WCAG AA contrast in every theme and scheme', async () => {
    const files = await generate();
    const palette = flatten(JSON.parse(files.get('tokens/palette.tokens.json')!) as Json);
    const failures: string[] = [];

    for (const [file, content] of files) {
      const theme = /^tokens\/color\.(.+)\.tokens\.json$/.exec(file)?.[1];
      if (!theme) {
        continue;
      }
      const tokens = new Map([...palette, ...flatten(JSON.parse(content) as Json)]);
      const colorOf = (name: string): Color => {
        const value = tokens.get(name)?.$value;
        if (typeof value === 'string') {
          return colorOf(value.slice(1, -1));
        }
        expect(value, `${theme}: ${name}`).toBeDefined();
        return value as Color;
      };

      for (const [foreground, background, minimum] of contrastPairs) {
        const [front, back] = [colorOf(foreground), colorOf(background)];
        expect(front.alpha ?? 1, `${theme}: ${foreground} is opaque`).toBe(1);
        expect(back.alpha ?? 1, `${theme}: ${background} is opaque`).toBe(1);
        if (contrast(front.hex, back.hex) < minimum) {
          failures.push(`${theme}: ${foreground} on ${background}`);
        }
      }
    }

    expect(failures.sort()).toEqual(knownContrastFailures);
  });
});
