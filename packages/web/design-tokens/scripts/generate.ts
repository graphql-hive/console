import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as prettier from 'prettier';

export const ROOT = path.resolve(import.meta.dirname, '..');

const PREFIX = 'hc';
const REM = 16;

// Figma names the family; CSS needs the name the font is loaded under, then fallbacks.
const FONT_STACKS: Record<string, string[]> = {
  'Instrument Sans': [
    'Instrument Sans Variable',
    'Instrument Sans',
    'ui-sans-serif',
    'system-ui',
    'sans-serif',
  ],
  'JetBrains Mono': [
    'JetBrains Mono Variable',
    'JetBrains Mono',
    'ui-monospace',
    'SFMono-Regular',
    'Menlo',
    'monospace',
  ],
  Redaction: ['Redaction', 'Georgia', 'serif'],
};
const GENERIC_FAMILIES = new Set([
  'ui-sans-serif',
  'system-ui',
  'sans-serif',
  'ui-monospace',
  'monospace',
  'serif',
]);

type Rgba = { r: number; g: number; b: number; a: number };
type RawValue = Rgba | { alias: string } | number | string | boolean;

type ColorSpace = 'srgb' | 'display-p3';

type Raw = {
  /** The Figma file's color profile. Every color in the file is a set of coordinates in it. */
  colorProfile: 'LEGACY' | 'SRGB' | 'DISPLAY_P3';
  collections: { id: string; name: string; modes: { id: string; name: string }[] }[];
  variables: {
    id: string;
    name: string;
    type: 'COLOR' | 'FLOAT' | 'STRING' | 'BOOLEAN';
    collectionId: string;
    description: string;
    values: Record<string, RawValue>;
  }[];
  textStyles: {
    id: string;
    name: string;
    description: string;
    fontSize: number;
    lineHeight: { unit: string; value?: number };
    letterSpacing: { unit: string; value: number };
    textCase: string;
    bound: Record<string, string>;
  }[];
  effectStyles: {
    id: string;
    name: string;
    description: string;
    effects: {
      type: string;
      color: Rgba;
      offset: { x: number; y: number };
      radius: number;
      spread: number;
      bound: Record<string, string>;
    }[];
  }[];
};

type Value =
  | { kind: 'alias'; to: string[] }
  | { kind: 'color'; rgba: Rgba; space: ColorSpace }
  | { kind: 'dimension'; px: number; unit: 'px' | 'rem' }
  | { kind: 'fontWeight'; weight: number }
  | { kind: 'fontFamily'; figma: string; stack: string[] }
  | { kind: 'cubicBezier'; points: number[] }
  | { kind: 'duration'; ms: number };

type Token = {
  path: string[];
  group: 'palette' | 'color' | 'layout' | 'type';
  type: 'color' | 'dimension' | 'fontWeight' | 'fontFamily' | 'cubicBezier' | 'duration';
  description: string;
  figmaId: string;
  light: Value;
  dark: Value;
};

type Json = { [key: string]: unknown };

const round = (n: number, places = 4) => Number(n.toFixed(places));
const byte = (n: number) => Math.round(n * 255);
const hex = (c: Rgba) =>
  '#' + [c.r, c.g, c.b].map(n => byte(n).toString(16).padStart(2, '0')).join('');
const srgbColor = (c: Rgba) =>
  round(c.a) === 1 ? hex(c) : `rgb(${byte(c.r)} ${byte(c.g)} ${byte(c.b)} / ${round(c.a)})`;
const cssColor = (c: Rgba, space: ColorSpace) =>
  space === 'srgb'
    ? srgbColor(c)
    : `color(display-p3 ${round(c.r)} ${round(c.g)} ${round(c.b)}${round(c.a) === 1 ? '' : ` / ${round(c.a)}`})`;

// Display P3 and sRGB share one transfer curve, so only the primaries differ.
const toLinear = (n: number) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
const fromLinear = (n: number) => (n <= 0.0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055);
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** The nearest sRGB color, for places that can't take a wide-gamut one. Out-of-gamut channels are clipped. */
function toSrgb(c: Rgba, space: ColorSpace): Rgba {
  if (space === 'srgb') {
    return c;
  }
  const [r, g, b] = [c.r, c.g, c.b].map(toLinear);
  return {
    r: clamp(fromLinear(1.2249401 * r - 0.2249404 * g)),
    g: clamp(fromLinear(-0.0420569 * r + 1.0420571 * g)),
    b: clamp(fromLinear(-0.0196376 * r - 0.0786361 * g + 1.0982735 * b)),
    a: c.a,
  };
}
const cssVar = (tokenPath: string[]) =>
  `--${PREFIX}-${tokenPath.filter(part => part !== '$root').join('-')}`;
const ref = (tokenPath: string[]) => `var(${cssVar(tokenPath)})`;
const camel = (name: string) =>
  name.replace(/-([a-z0-9])/g, (_, char: string) => char.toUpperCase());
const natural = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true });

function cssValue(value: Value): string {
  switch (value.kind) {
    case 'alias':
      return ref(value.to);
    case 'color':
      return cssColor(value.rgba, value.space);
    case 'dimension':
      return value.unit === 'rem' ? `${round(value.px / REM)}rem` : `${value.px}px`;
    case 'fontWeight':
      return String(value.weight);
    case 'fontFamily':
      return value.stack.map(name => (GENERIC_FAMILIES.has(name) ? name : `'${name}'`)).join(', ');
    case 'cubicBezier':
      return `cubic-bezier(${value.points.join(', ')})`;
    case 'duration':
      return `${value.ms}ms`;
  }
}

function dtcgValue(value: Value): unknown {
  switch (value.kind) {
    case 'alias':
      return `{${value.to.join('.')}}`;
    case 'color': {
      const { r, g, b, a } = value.rgba;
      return {
        colorSpace: value.space,
        components: [round(r), round(g), round(b)],
        ...(round(a) === 1 ? {} : { alpha: round(a) }),
        hex: hex(toSrgb(value.rgba, value.space)),
      };
    }
    case 'dimension':
      return value.unit === 'rem'
        ? { value: round(value.px / REM), unit: 'rem' }
        : { value: value.px, unit: 'px' };
    case 'fontWeight':
      return value.weight;
    case 'fontFamily':
      return value.stack;
    case 'cubicBezier':
      return value.points;
    case 'duration':
      return { value: value.ms, unit: 'ms' };
  }
}

function setIn(tree: Json, tokenPath: string[], leaf: Json) {
  let node = tree;
  for (const part of tokenPath.slice(0, -1)) {
    node[part] ??= {};
    node = node[part] as Json;
    if ('$value' in node) {
      throw new Error(`${tokenPath.join('/')} nests under a token`);
    }
  }
  const last = tokenPath[tokenPath.length - 1];
  if (last in node) {
    throw new Error(`${tokenPath.join('/')} is defined twice or is also a group`);
  }
  node[last] = leaf;
}

function readTokens(raw: Raw) {
  const collection = (name: string) => {
    const found = raw.collections.find(c => c.name === name);
    if (!found) {
      throw new Error(`Figma collection "${name}" is missing`);
    }
    return found;
  };
  const mode = (collectionName: string, modeName: string) => {
    const found = collection(collectionName).modes.find(m => m.name === modeName);
    if (!found) {
      throw new Error(`Mode "${modeName}" is missing from "${collectionName}"`);
    }
    return found.id;
  };

  const groups = new Map<string, { group: Token['group']; light: string; dark: string }>([
    [
      collection('Palette').id,
      { group: 'palette', light: mode('Palette', 'Value'), dark: mode('Palette', 'Value') },
    ],
    [
      collection('Color').id,
      { group: 'color', light: mode('Color', 'Light'), dark: mode('Color', 'Dark') },
    ],
    [
      collection('Layout').id,
      { group: 'layout', light: mode('Layout', 'Value'), dark: mode('Layout', 'Value') },
    ],
    [
      collection('Type').id,
      { group: 'type', light: mode('Type', 'Value'), dark: mode('Type', 'Value') },
    ],
  ]);
  // Prototype holds interaction state for the Figma prototype, not design decisions.
  const skipped = new Set([collection('Prototype').id]);

  const pathById = new Map(raw.variables.map(v => [v.id, v.name.split('/')]));
  const space: ColorSpace = raw.colorProfile === 'DISPLAY_P3' ? 'display-p3' : 'srgb';

  function convert(variable: Raw['variables'][number], value: RawValue): Value {
    if (typeof value === 'object' && 'alias' in value) {
      const to = pathById.get(value.alias);
      if (!to) {
        throw new Error(`${variable.name} aliases an unknown variable ${value.alias}`);
      }
      return { kind: 'alias', to };
    }
    if (variable.type === 'COLOR' && typeof value === 'object') {
      return { kind: 'color', rgba: value, space };
    }
    if (variable.type === 'FLOAT' && typeof value === 'number') {
      if (/^space\//.test(variable.name) || /^type\/.+\/(size|line-height)$/.test(variable.name)) {
        return { kind: 'dimension', px: value, unit: 'rem' };
      }
      if (/^radius\//.test(variable.name)) {
        return { kind: 'dimension', px: value, unit: 'px' };
      }
      if (/^type\/.+\/weight$/.test(variable.name)) {
        return { kind: 'fontWeight', weight: value };
      }
      if (/^motion\/duration\//.test(variable.name)) {
        return { kind: 'duration', ms: value };
      }
    }
    // Figma has no easing type, so a curve is kept as the CSS function in a string variable.
    if (
      variable.type === 'STRING' &&
      typeof value === 'string' &&
      /^motion\/ease\//.test(variable.name)
    ) {
      const points = /^cubic-bezier\(([^)]+)\)$/.exec(value)?.[1].split(',').map(Number);
      if (points?.length !== 4 || points.some(Number.isNaN)) {
        throw new Error(
          `${variable.name} must be a cubic-bezier() with four numbers, got "${value}"`,
        );
      }
      return { kind: 'cubicBezier', points };
    }
    if (variable.type === 'STRING' && typeof value === 'string' && /^font\//.test(variable.name)) {
      const stack = FONT_STACKS[value];
      if (!stack) {
        throw new Error(`No font stack for "${value}" (${variable.name}); add one to FONT_STACKS`);
      }
      return { kind: 'fontFamily', figma: value, stack };
    }
    throw new Error(`Don't know how to output ${variable.name} (${variable.type})`);
  }

  const tokens: Token[] = [];
  for (const variable of raw.variables) {
    if (skipped.has(variable.collectionId)) {
      continue;
    }
    const target = groups.get(variable.collectionId);
    if (!target) {
      throw new Error(`${variable.name} is in a collection the generator doesn't know`);
    }
    const light = convert(variable, variable.values[target.light]);
    const dark = convert(variable, variable.values[target.dark]);
    const concrete = light.kind === 'alias' ? dark : light;
    tokens.push({
      path: variable.name.split('/'),
      group: target.group,
      type: concrete.kind === 'alias' ? 'color' : concrete.kind,
      description: variable.description,
      figmaId: variable.id,
      light,
      dark,
    });
  }
  tokens.sort((a, b) => natural(a.path.join('/'), b.path.join('/')));
  return { tokens, pathById };
}

function build(raw: Raw) {
  const { tokens, pathById } = readTokens(raw);
  const byPath = new Map(tokens.map(token => [token.path.join('/'), token]));

  function resolve(value: Value, theme: 'light' | 'dark'): Exclude<Value, { kind: 'alias' }> {
    if (value.kind !== 'alias') {
      return value;
    }
    const target = byPath.get(value.to.join('/'));
    if (!target) {
      throw new Error(`Alias to ${value.to.join('/')} does not resolve`);
    }
    return resolve(target[theme], theme);
  }

  const boundPath = (owner: string, id: string | undefined) => {
    const found = id ? pathById.get(id) : undefined;
    if (!found) {
      throw new Error(`${owner} is not bound to a variable`);
    }
    return found;
  };

  const shadows = raw.effectStyles
    .map(style => ({
      path: [...style.name.split('/'), '$root'],
      description: style.description,
      figmaId: style.id,
      layers: style.effects.map(effect => {
        if (effect.type !== 'DROP_SHADOW' && effect.type !== 'INNER_SHADOW') {
          throw new Error(`${style.name} has a ${effect.type} effect, which is not a shadow`);
        }
        return {
          inset: effect.type === 'INNER_SHADOW',
          x: effect.offset.x,
          y: effect.offset.y,
          blur: effect.radius,
          spread: effect.spread,
          color: boundPath(`A layer of ${style.name}`, effect.bound.color),
        };
      }),
    }))
    .sort((a, b) => natural(a.path.join('/'), b.path.join('/')));

  const typography = raw.textStyles
    .map(style => {
      if (style.lineHeight.unit !== 'PIXELS' || style.letterSpacing.unit !== 'PERCENT') {
        throw new Error(
          `${style.name} uses a line height or letter spacing unit the generator doesn't know`,
        );
      }
      return {
        name: style.name,
        description: style.description,
        figmaId: style.id,
        fontFamily: boundPath(`${style.name} font family`, style.bound.fontFamily),
        fontSize: boundPath(`${style.name} font size`, style.bound.fontSize),
        fontWeight: boundPath(`${style.name} font weight`, style.bound.fontWeight),
        lineHeight: boundPath(`${style.name} line height`, style.bound.lineHeight),
        lineHeightRatio: round((style.lineHeight.value ?? 0) / style.fontSize),
        letterSpacingPx: round((style.fontSize * style.letterSpacing.value) / 100),
        letterSpacingEm: round(style.letterSpacing.value / 100),
        uppercase: style.textCase === 'UPPER',
      };
    })
    .sort((a, b) => natural(a.name, b.name));

  // DTCG
  const figma = (id: string) => ({ $extensions: { 'com.figma': { id } } });
  const describe = (text: string) => (text ? { $description: text } : {});

  const dtcg: Record<'palette' | 'layout' | 'type' | 'shadow' | 'light' | 'dark', Json> = {
    palette: {},
    layout: {},
    type: {},
    shadow: {},
    light: {},
    dark: {},
  };
  for (const token of tokens) {
    const leaf = (theme: 'light' | 'dark') => ({
      $type: token.type,
      $value: dtcgValue(token[theme]),
      ...describe(token.description),
      $extensions: {
        'com.figma': {
          id: token.figmaId,
          ...(token.light.kind === 'fontFamily' ? { family: token.light.figma } : {}),
        },
      },
    });
    if (token.group === 'color') {
      setIn(dtcg.light, token.path, leaf('light'));
      setIn(dtcg.dark, token.path, leaf('dark'));
    } else {
      setIn(dtcg[token.group], token.path, leaf('light'));
    }
  }
  const px = (value: number) => ({ value, unit: 'px' });
  for (const shadow of shadows) {
    setIn(dtcg.shadow, shadow.path, {
      $type: 'shadow',
      $value: shadow.layers.map(layer => ({
        color: `{${layer.color.join('.')}}`,
        offsetX: px(layer.x),
        offsetY: px(layer.y),
        blur: px(layer.blur),
        spread: px(layer.spread),
        ...(layer.inset ? { inset: true } : {}),
      })),
      ...describe(shadow.description),
      ...figma(shadow.figmaId),
    });
  }
  for (const style of typography) {
    setIn(dtcg.type, ['typography', style.name], {
      $type: 'typography',
      $value: {
        fontFamily: `{${style.fontFamily.join('.')}}`,
        fontSize: `{${style.fontSize.join('.')}}`,
        fontWeight: `{${style.fontWeight.join('.')}}`,
        lineHeight: style.lineHeightRatio,
        letterSpacing: px(style.letterSpacingPx),
      },
      ...describe(style.description),
      $extensions: {
        'com.figma': { id: style.figmaId, ...(style.uppercase ? { textCase: 'UPPER' } : {}) },
      },
    });
  }
  const resolver = {
    $schema: 'https://www.designtokens.org/schemas/2025.10/resolver.json',
    name: 'Hive Console design tokens',
    version: '2025.10',
    sets: {
      base: {
        sources: ['palette', 'layout', 'type', 'shadow'].map(name => ({
          $ref: `${name}.tokens.json`,
        })),
      },
    },
    modifiers: {
      theme: {
        contexts: {
          light: [{ $ref: 'color.light.tokens.json' }],
          dark: [{ $ref: 'color.dark.tokens.json' }],
        },
        default: 'light',
      },
    },
    resolutionOrder: [{ $ref: '#/sets/base' }, { $ref: '#/modifiers/theme' }],
  };

  // CSS
  const shadowCss = (shadow: (typeof shadows)[number]) =>
    shadow.layers
      .map(layer =>
        [
          layer.inset ? 'inset' : '',
          ...[layer.x, layer.y, layer.blur, layer.spread].map(n => (n === 0 ? '0' : `${n}px`)),
          ref(layer.color),
        ]
          .filter(Boolean)
          .join(' '),
      )
      .join(', ');
  const declare = (list: Token[], theme: 'light' | 'dark') =>
    list.map(token => `  ${cssVar(token.path)}: ${cssValue(token[theme])};`);
  const colorTokens = tokens.filter(token => token.group === 'color');
  const shadowLines = shadows.map(shadow => `  ${cssVar(shadow.path)}: ${shadowCss(shadow)};`);
  const css = [
    '/* Generated by scripts/generate.ts from figma/raw.json. Do not edit. */',
    '',
    ":root,\n[data-theme='light'] {",
    '  color-scheme: light;',
    '',
    ...declare(
      tokens.filter(token => token.group === 'palette'),
      'light',
    ),
    '',
    ...declare(
      tokens.filter(token => token.group === 'layout'),
      'light',
    ),
    '',
    ...declare(
      tokens.filter(token => token.group === 'type'),
      'light',
    ),
    '',
    ...declare(colorTokens, 'light'),
    '',
    ...shadowLines,
    '}',
    '',
    // Shadows are repeated so their color references resolve against the dark values.
    ".dark,\n[data-theme='dark'] {",
    '  color-scheme: dark;',
    '',
    ...declare(colorTokens, 'dark'),
    '',
    ...shadowLines,
    '}',
    '',
  ].join('\n');

  // TypeScript
  const key = (name: string) => {
    // Figma can't put a dot in a variable name, so a half step is `space/1-5` there. In code it is
    // the number 1.5, which keeps `gap={1.5}` in line with the whole steps.
    if (/^\d+-\d+$/.test(name)) {
      return name.replace('-', '.');
    }
    const k = camel(name);
    return /^([A-Za-z_$][\w$]*|\d+)$/.test(k) ? k : JSON.stringify(k);
  };
  type Leaf = { doc: string; code: string };
  type Tree = { [name: string]: Tree | Leaf };
  const isLeaf = (node: Tree | Leaf): node is Leaf => typeof (node as Leaf).code === 'string';
  const put = (tree: Tree, tokenPath: string[], leaf: Leaf) => {
    let node = tree;
    for (const part of tokenPath.slice(0, -1)) {
      node[part] ??= {};
      node = node[part] as Tree;
    }
    node[tokenPath[tokenPath.length - 1]] = leaf;
  };
  const print = (tree: Tree, depth = 1): string => {
    const pad = '  '.repeat(depth);
    const step = (name: string) => Number(name.replace('-', '.'));
    const entries = Object.entries(tree);
    // JS lists integer keys first, which would leave a half step after 12.
    if (entries.every(([name]) => /^\d+(-\d+)?$/.test(name))) {
      entries.sort(([a], [b]) => step(a) - step(b));
    }
    const lines = entries.map(([name, node]) => {
      if (isLeaf(node)) {
        const doc = node.doc ? `${pad}/** ${node.doc.replaceAll('*/', '*\\/')} */\n` : '';
        return `${doc}${pad}${key(name)}: ${node.code},`;
      }
      return `${pad}${key(name)}: ${print(node, depth + 1)},`;
    });
    return `{\n${lines.join('\n')}\n${'  '.repeat(depth - 1)}}`;
  };

  // The palette and the colors that make up a shadow are implementation detail: reachable in
  // CSS, deliberately absent from the typed surface.
  const isPublic = (token: Token) => token.group !== 'palette' && token.path[0] !== 'shadow';

  const varsTree: Tree = {};
  for (const token of tokens.filter(isPublic)) {
    put(varsTree, token.path, { doc: token.description, code: `'${ref(token.path)}'` });
  }
  for (const shadow of shadows) {
    put(varsTree, shadow.path.slice(0, -1), {
      doc: shadow.description,
      code: `'${ref(shadow.path)}'`,
    });
  }
  const typographyTree: Tree = {};
  for (const style of typography) {
    const parts = [
      `fontFamily: '${ref(style.fontFamily)}'`,
      `fontSize: '${ref(style.fontSize)}'`,
      `fontWeight: '${ref(style.fontWeight)}'`,
      `lineHeight: '${ref(style.lineHeight)}'`,
      ...(style.letterSpacingEm ? [`letterSpacing: '${style.letterSpacingEm}em'`] : []),
      ...(style.uppercase ? [`textTransform: 'uppercase'`] : []),
    ];
    typographyTree[style.name] = { doc: style.description, code: `{ ${parts.join(', ')} }` };
  }
  const header = '// Generated by scripts/generate.ts from figma/raw.json. Do not edit.\n\n';
  const varsTs =
    header +
    `/** Every themeable token as a CSS \`var()\` reference, for use in styles. */\n` +
    `export const vars = ${print(varsTree)} as const;\n\n` +
    `/** The text styles as style objects, ready to spread into a style. */\n` +
    `export const typography = ${print(typographyTree)} as const;\n`;

  const colorTree = (theme: 'light' | 'dark') => {
    const tree: Tree = {};
    for (const token of colorTokens.filter(isPublic)) {
      const resolved = resolve(token[theme], theme);
      const code =
        resolved.kind === 'color'
          ? srgbColor(toSrgb(resolved.rgba, resolved.space))
          : cssValue(resolved);
      put(tree, token.path, { doc: '', code: `'${code}'` });
    }
    return tree;
  };
  const pxTree = (prefix: string) => {
    const tree: Tree = {};
    for (const token of tokens.filter(t => t.path[0] === prefix)) {
      const value = token.light;
      if (value.kind === 'dimension') {
        put(tree, token.path.slice(1), { doc: '', code: String(value.px) });
      }
    }
    return tree;
  };
  const valuesTs =
    header +
    `/** Resolved colors per theme, for places that can't read CSS variables (canvas, email). */\n` +
    `export const colors = {\n  light: ${print(colorTree('light'), 2)},\n  dark: ${print(colorTree('dark'), 2)},\n} as const;\n\n` +
    `/** Spacing steps in px. */\nexport const space = ${print(pxTree('space'))} as const;\n\n` +
    `/** Corner radii in px. */\nexport const radius = ${print(pxTree('radius'))} as const;\n`;

  const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';
  return new Map<string, string>([
    ['tokens/palette.tokens.json', json(dtcg.palette)],
    ['tokens/layout.tokens.json', json(dtcg.layout)],
    ['tokens/type.tokens.json', json(dtcg.type)],
    ['tokens/shadow.tokens.json', json(dtcg.shadow)],
    ['tokens/color.light.tokens.json', json(dtcg.light)],
    ['tokens/color.dark.tokens.json', json(dtcg.dark)],
    ['tokens/tokens.resolver.json', json(resolver)],
    ['src/tokens.css', css],
    ['src/vars.ts', varsTs],
    ['src/values.ts', valuesTs],
  ]);
}

/** Every generated file, formatted as it is committed, keyed by its path in the package. */
export async function generate(): Promise<Map<string, string>> {
  const raw = JSON.parse(await readFile(path.join(ROOT, 'figma/raw.json'), 'utf8')) as Raw;
  const files = new Map<string, string>();
  for (const [file, content] of build(raw)) {
    const filepath = path.join(ROOT, file);
    const config = await prettier.resolveConfig(filepath);
    files.set(file, await prettier.format(content, { ...config, filepath }));
  }
  return files;
}

if (process.argv[1] === import.meta.filename) {
  for (const [file, content] of await generate()) {
    await mkdir(path.dirname(path.join(ROOT, file)), { recursive: true });
    await writeFile(path.join(ROOT, file), content);
  }
}
