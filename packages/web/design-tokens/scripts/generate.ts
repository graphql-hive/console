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
  'Barlow Condensed': ['Barlow Condensed', 'Arial Narrow', 'ui-sans-serif', 'sans-serif'],
  Orbitron: ['Orbitron Variable', 'Orbitron', 'ui-sans-serif', 'sans-serif'],
  VT323: ['VT323', 'ui-monospace', 'monospace'],
  'IBM Plex Mono': ['IBM Plex Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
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
  collections: {
    id: string;
    name: string;
    defaultModeId: string;
    modes: { id: string; name: string }[];
  }[];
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
  | { kind: 'duration'; ms: number }
  | { kind: 'number'; value: number };

/**
 * One theme in one color scheme, named as `data-theme` names it: `light` and `dark` are Hive, the
 * others `<theme>-<scheme>`.
 */
type Context = { id: string; theme: string; scheme: 'light' | 'dark' };

const HIVE = 'hive';

type Token = {
  path: string[];
  group: 'palette' | 'color' | 'layout' | 'type';
  type: Exclude<Value, { kind: 'alias' }>['kind'];
  description: string;
  figmaId: string;
  /** By context id. */
  values: Record<string, Value>;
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
    case 'number':
      return String(value.value);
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
    case 'number':
      return value.value;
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

  // A collection's default mode is Hive, whatever Figma calls it. Every other mode of Layout is a
  // theme, by its lowercased name.
  const hiveMode = (collectionName: string) => {
    const { defaultModeId, modes } = collection(collectionName);
    return modes.find(m => m.id === defaultModeId)!.name;
  };
  const themeModes = collection('Layout')
    .modes.map(m => m.name)
    .filter(name => name !== hiveMode('Layout'));
  const themeOf = (modeName: string) => modeName.toLowerCase().replaceAll(' ', '-');
  const contexts: Context[] = [
    { id: 'light', theme: HIVE, scheme: 'light' },
    { id: 'dark', theme: HIVE, scheme: 'dark' },
    ...themeModes.flatMap(name =>
      (['light', 'dark'] as const).map(scheme => ({
        id: `${themeOf(name)}-${scheme}`,
        theme: themeOf(name),
        scheme,
      })),
    ),
  ];
  // Figma's mode for each context, in each collection.
  const modeFor = (collectionName: string, context: Context) => {
    const name = themeModes.find(n => themeOf(n) === context.theme);
    if (collectionName === 'Palette') {
      return mode('Palette', hiveMode('Palette'));
    }
    if (collectionName === 'Color') {
      const scheme = context.scheme === 'light' ? 'Light' : 'Dark';
      // Hive's light is the default mode, and its dark is the same name ending in Dark.
      const hive = hiveMode('Color').replace(/Light$/, scheme);
      return mode('Color', name ? `${name} ${scheme}` : hive);
    }
    return mode(collectionName, name ?? hiveMode(collectionName));
  };
  const groups = new Map<string, { group: Token['group']; modes: Record<string, string> }>(
    (
      [
        ['Palette', 'palette'],
        ['Color', 'color'],
        ['Layout', 'layout'],
        ['Type', 'type'],
      ] as const
    ).map(([name, group]) => [
      collection(name).id,
      {
        group,
        modes: Object.fromEntries(contexts.map(context => [context.id, modeFor(name, context)])),
      },
    ]),
  );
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
      if (
        /^radius\//.test(variable.name) ||
        /^shadow\/.+\/(x|y|blur|spread)$/.test(variable.name)
      ) {
        return { kind: 'dimension', px: value, unit: 'px' };
      }
      if (/^motion\/opacity\//.test(variable.name)) {
        return { kind: 'number', value: round(value) };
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
    const values = Object.fromEntries(
      Object.entries(target.modes).map(([id, modeId]) => [
        id,
        convert(variable, variable.values[modeId]),
      ]),
    );
    const concrete = Object.values(values).find(
      (value): value is Exclude<Value, { kind: 'alias' }> => value.kind !== 'alias',
    );
    tokens.push({
      path: variable.name.split('/'),
      group: target.group,
      // A color that only ever aliases is still a color.
      type: concrete?.kind ?? 'color',
      description: variable.description,
      figmaId: variable.id,
      values,
    });
  }
  tokens.sort((a, b) => natural(a.path.join('/'), b.path.join('/')));
  return { tokens, pathById, contexts };
}

function build(raw: Raw) {
  const { tokens, pathById, contexts } = readTokens(raw);
  const byPath = new Map(tokens.map(token => [token.path.join('/'), token]));
  const themes = [...new Set(contexts.map(context => context.theme))];
  const firstOf = (theme: string) => contexts.find(context => context.theme === theme)!.id;

  type Concrete = Exclude<Value, { kind: 'alias' }>;
  function resolve(value: Value, context: string): Concrete {
    if (value.kind !== 'alias') {
      return value;
    }
    const target = byPath.get(value.to.join('/'));
    if (!target) {
      throw new Error(`Alias to ${value.to.join('/')} does not resolve`);
    }
    return resolve(target.values[context], context);
  }

  const boundPath = (owner: string, id: string | undefined) => {
    const found = id ? pathById.get(id) : undefined;
    if (!found) {
      throw new Error(`${owner} is not bound to a variable`);
    }
    return found;
  };

  // A shadow length is a variable when the layer binds one, and a number of px when it doesn't.
  type Length = number | string[];
  const length = (id: string | undefined, px: number): Length =>
    id ? boundPath('A shadow length', id) : px;
  const pxIn = (value: Length, context: string) => {
    if (typeof value === 'number') {
      return value;
    }
    const resolved = resolve({ kind: 'alias', to: value }, context);
    if (resolved.kind !== 'dimension') {
      throw new Error(`${value.join('/')} is a shadow length but not a dimension`);
    }
    return resolved.px;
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
          x: length(effect.bound.offsetX, effect.offset.x),
          y: length(effect.bound.offsetY, effect.offset.y),
          blur: length(effect.bound.radius, effect.radius),
          spread: length(effect.bound.spread, effect.spread),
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

  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const colorTokens = tokens.filter(token => token.group === 'color');
  const baseTokens = (group: Token['group']) => tokens.filter(token => token.group === group);
  // Layout and type tokens that a theme changes from Hive's.
  const themedIn = (theme: string) =>
    tokens.filter(
      token =>
        (token.group === 'layout' || token.group === 'type') &&
        !same(token.values[firstOf(theme)], token.values.light),
    );
  const themed = tokens.filter(token => themes.some(theme => themedIn(theme).includes(token)));
  // Which themes use each palette family, so a family Hive never uses can live in the theme files.
  const paletteUsers = new Map<string, Set<string>>();
  for (const context of contexts) {
    for (const token of tokens.filter(token => token.group !== 'palette')) {
      let value = token.values[context.id];
      while (value.kind === 'alias') {
        const target = byPath.get(value.to.join('/'))!;
        if (target.group === 'palette') {
          paletteUsers.set(
            target.path[1],
            (paletteUsers.get(target.path[1]) ?? new Set()).add(context.theme),
          );
        }
        value = target.values[context.id];
      }
    }
  }
  const paletteIn = (theme: string) =>
    baseTokens('palette').filter(token => {
      const users = paletteUsers.get(token.path[1]);
      return theme === HIVE
        ? !users || users.has(HIVE)
        : users !== undefined && !users.has(HIVE) && users.has(theme);
    });
  // The lengths of a shadow are spelled out in its DTCG value, so they aren't tokens there.
  const isShadowLength = (token: Token) => token.path[0] === 'shadow';

  // DTCG
  const figma = (id: string) => ({ $extensions: { 'com.figma': { id } } });
  const describe = (text: string) => (text ? { $description: text } : {});
  const leaf = (token: Token, context: string) => {
    const value = token.values[context];
    return {
      $type: token.type,
      $value: dtcgValue(value),
      ...describe(token.description),
      $extensions: {
        'com.figma': {
          id: token.figmaId,
          ...(value.kind === 'fontFamily' ? { family: value.figma } : {}),
        },
      },
    };
  };
  const px = (value: number) => ({ value, unit: 'px' });
  const shadowLeaf = (shadow: (typeof shadows)[number], context: string) => ({
    $type: 'shadow',
    $value: shadow.layers.map(layer => ({
      color: `{${layer.color.join('.')}}`,
      offsetX: px(pxIn(layer.x, context)),
      offsetY: px(pxIn(layer.y, context)),
      blur: px(pxIn(layer.blur, context)),
      spread: px(pxIn(layer.spread, context)),
      ...(layer.inset ? { inset: true } : {}),
    })),
    ...describe(shadow.description),
    ...figma(shadow.figmaId),
  });
  const colorFile = (context: Context) => `color.${context.id}.tokens.json`;
  const themeFile = (theme: string) => `theme.${theme}.tokens.json`;

  const dtcg = new Map<string, Json>();
  const tree = (file: string) => {
    if (!dtcg.has(file)) {
      dtcg.set(file, {});
    }
    return dtcg.get(file)!;
  };
  for (const name of ['palette', 'layout', 'type', 'shadow']) {
    tree(`${name}.tokens.json`);
  }
  for (const token of tokens) {
    if (token.group === 'color') {
      for (const context of contexts) {
        setIn(tree(colorFile(context)), token.path, leaf(token, context.id));
      }
    } else if (!isShadowLength(token)) {
      setIn(tree(`${token.group}.tokens.json`), token.path, leaf(token, 'light'));
    }
  }
  for (const shadow of shadows) {
    setIn(tree('shadow.tokens.json'), shadow.path, shadowLeaf(shadow, 'light'));
  }
  for (const style of typography) {
    setIn(tree('type.tokens.json'), ['typography', style.name], {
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
  for (const theme of themes.filter(theme => theme !== HIVE)) {
    const file = tree(themeFile(theme));
    for (const token of themedIn(theme).filter(token => !isShadowLength(token))) {
      setIn(file, token.path, leaf(token, firstOf(theme)));
    }
    for (const shadow of shadows) {
      const own = shadowLeaf(shadow, firstOf(theme));
      if (!same(own, shadowLeaf(shadow, 'light'))) {
        setIn(file, shadow.path, own);
      }
    }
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
        contexts: Object.fromEntries(
          contexts.map(context => [
            context.id,
            [
              ...(context.theme === HIVE ? [] : [{ $ref: themeFile(context.theme) }]),
              { $ref: colorFile(context) },
            ],
          ]),
        ),
        default: 'light',
      },
    },
    resolutionOrder: [{ $ref: '#/sets/base' }, { $ref: '#/modifiers/theme' }],
  };

  // CSS
  // A length no theme changes is written out, so only the ones that change are variables.
  const pxCss = (n: number) => (n === 0 ? '0' : `${n}px`);
  const lengthCss = (value: Length) =>
    typeof value === 'number'
      ? pxCss(value)
      : themed.some(token => token.path.join('/') === value.join('/'))
        ? ref(value)
        : pxCss(pxIn(value, 'light'));
  const shadowCss = (shadow: (typeof shadows)[number]) =>
    shadow.layers
      .map(layer =>
        [
          layer.inset ? 'inset' : '',
          ...[layer.x, layer.y, layer.blur, layer.spread].map(lengthCss),
          ref(layer.color),
        ]
          .filter(Boolean)
          .join(' '),
      )
      .join(', ');
  const declare = (list: Token[], context: string) =>
    list.map(token => `  ${cssVar(token.path)}: ${cssValue(token.values[context])};`);
  const shadowLines = shadows.map(shadow => `  ${cssVar(shadow.path)}: ${shadowCss(shadow)};`);
  const selector = (id: string) => `[data-theme='${id}']`;
  // A scheme's block repeats the shadows, so their references resolve against its own colors.
  const schemeBlock = (context: Context, head: string, before: string[] = []) => [
    `${head} {`,
    `  color-scheme: ${context.scheme};`,
    '',
    ...before,
    ...declare(colorTokens, context.id),
    '',
    ...shadowLines,
    '}',
    '',
  ];
  const [light, dark] = contexts;
  const cssHeader = '/* Generated by scripts/generate.ts from figma/raw.json. Do not edit. */';
  const css = [
    cssHeader,
    '',
    ...schemeBlock(light, `:root,\n${selector('light')}`, [
      ...declare(paletteIn(HIVE), 'light'),
      '',
      ...declare(
        baseTokens('layout').filter(token => !isShadowLength(token) || themed.includes(token)),
        'light',
      ),
      '',
      ...declare(baseTokens('type'), 'light'),
      '',
    ]),
    // Hive's own values for what the themes change, for a Hive scope inside a themed one.
    ...schemeBlock(
      dark,
      `.dark,\n${selector('dark')}`,
      themed.length ? [...declare(themed, 'dark'), ''] : [],
    ),
  ].join('\n');
  // A theme other than Hive is its own file, so a page loads only the one in use.
  const otherThemes = themes.filter(theme => theme !== HIVE);
  const themeCss = otherThemes.map(theme => {
    const own = contexts.filter(context => context.theme === theme);
    return [
      `src/themes/${theme}.css`,
      [
        cssHeader,
        '',
        `${own.map(context => selector(context.id)).join(',\n')} {`,
        ...declare(paletteIn(theme), own[0].id),
        '',
        ...declare(themedIn(theme), own[0].id),
        '}',
        '',
        ...own.flatMap(context => schemeBlock(context, selector(context.id))),
      ].join('\n'),
    ] as [string, string];
  });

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

  // The palette and the colors and lengths that make up a shadow are implementation detail:
  // reachable in CSS, deliberately absent from the typed surface.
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

  const colorTree = (context: string) => {
    const tree: Tree = {};
    for (const token of colorTokens.filter(isPublic)) {
      const resolved = resolve(token.values[context], context);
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
      const value = token.values.light;
      if (value.kind === 'dimension') {
        put(tree, token.path.slice(1), { doc: '', code: String(value.px) });
      }
    }
    return tree;
  };
  const colorTrees = contexts
    .map(context => `  ${key(context.id)}: ${print(colorTree(context.id), 2)},`)
    .join('\n');
  const valuesTs =
    header +
    `/** The themes. Each is a \`data-theme\` of \`<theme>-light\` and \`<theme>-dark\`, except Hive's \`light\` and \`dark\`. */\n` +
    `export const themes = ${JSON.stringify(themes).replaceAll('"', "'")} as const;\n\n` +
    `/** The \`data-theme\` values: each theme in each color scheme. */\n` +
    `export const themeContexts = ${JSON.stringify(contexts.map(context => context.id)).replaceAll('"', "'")} as const;\n\n` +
    `/** Resolved colors per \`data-theme\`, for places that can't read CSS variables (canvas, email). */\n` +
    `export const colors = {\n${colorTrees}\n} as const;\n\n` +
    `/** Hive's spacing steps in px. */\nexport const space = ${print(pxTree('space'))} as const;\n\n` +
    `/** Hive's corner radii in px. */\nexport const radius = ${print(pxTree('radius'))} as const;\n`;

  const loadThemeTs =
    `/// <reference path="./css.d.ts" />\n` +
    header +
    `import type { themes } from './values';\n\n` +
    `const files: Partial<Record<(typeof themes)[number], () => Promise<unknown>>> = {\n` +
    otherThemes.map(theme => `  ${key(theme)}: () => import('./themes/${theme}.css'),\n`).join('') +
    `};\n\n` +
    `/**\n * Loads a theme's CSS, once. Await it before setting the theme's \`data-theme\`. Hive is in\n` +
    ` * \`tokens.css\`, so it has nothing to load.\n */\n` +
    `export const loadTheme = async (theme: (typeof themes)[number]): Promise<void> => {\n` +
    `  await files[theme]?.();\n};\n`;
  const cssDts = header + `declare module '*.css' {}\n`;

  const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';
  return new Map<string, string>([
    ...[...dtcg].map(([file, content]) => [`tokens/${file}`, json(content)] as [string, string]),
    ['tokens/tokens.resolver.json', json(resolver)],
    ['src/tokens.css', css],
    ...themeCss,
    ['src/load-theme.ts', loadThemeTs],
    ['src/css.d.ts', cssDts],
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
