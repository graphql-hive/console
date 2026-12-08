import type { ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import type { colors } from '@graphql-hive/design-tokens';
import dark from '@graphql-hive/design-tokens/tokens/color.dark.tokens.json';
import light from '@graphql-hive/design-tokens/tokens/color.light.tokens.json';
import palette from '@graphql-hive/design-tokens/tokens/palette.tokens.json';
import { Tooltip } from '../components/floating/tooltip/tooltip';
import { Link } from '../components/primitives/link/link';
import { colorsInUse, type InUse as InUseEntry } from './colors-in-use';
import { oklch } from './oklch';
import { foundationsStyles } from './foundations.css';

export const nav: NavPath = 'Foundations/Colors';

type Group = keyof typeof colors.light;

type Color = { colorSpace: string; components: number[]; alpha?: number; hex: string };
type Token = { $value: Color | string; $description?: string };
type Tree = { [key: string]: Tree | Token };

const themes = [
  { name: 'Light', tree: { ...palette, ...light } as unknown as Tree },
  { name: 'Dark', tree: { ...palette, ...dark } as unknown as Tree },
];

const camel = (key: string) => key.replace(/-([a-z0-9])/g, (_, char: string) => char.toUpperCase());

function tokenAt(tree: Tree, path: string[]): Token {
  return path.reduce<Tree | Token>((node, part) => (node as Tree)[part], tree) as Token;
}

/** Follows a token's aliases to its color, keeping the names it passed through. */
function resolve(tree: Tree, path: string[]): { aliases: string[]; color: Color } {
  const aliases: string[] = [];
  let value = tokenAt(tree, path).$value;
  while (typeof value === 'string') {
    const next = value.slice(1, -1).split('.');
    aliases.push(next.join('/'));
    value = tokenAt(tree, next).$value;
  }
  return { aliases, color: value };
}

const alphaPart = (color: Color) => (color.alpha === undefined ? '' : ` / ${color.alpha}`);
const cssColor = (color: Color) =>
  color.colorSpace === 'srgb'
    ? `rgb(${color.components.map(n => Math.round(n * 255)).join(' ')}${alphaPart(color)})`
    : `color(${color.colorSpace} ${color.components.join(' ')}${alphaPart(color)})`;
// The hex Figma's picker shows: the same components, read without converting to sRGB.
const figmaHex = (color: Color) =>
  color.components
    .map(n =>
      Math.round(n * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
    .toUpperCase();

const inUse = (group: Group, key: string) =>
  (colorsInUse[group] as Record<string, InUseEntry> | undefined)?.[key];

function InUse(props: { entry: InUseEntry | undefined }): ReactElement | null {
  if (!props.entry) return null;
  const { preview, look, highlight } = props.entry;
  const [component, name] = preview.split('/').slice(1);
  const href =
    import.meta.env.BASE_URL +
    preview +
    (highlight ? `?_highlight=${encodeURIComponent(highlight)}` : '');

  return (
    <span>
      <Tooltip
        side="left"
        delay={0}
        content={
          <>
            {component} / {name?.replace(/(?!^)[A-Z]/g, ' $&')}
            <br />
            {look}
          </>
        }
      >
        <Link href={href}>In use</Link>
      </Tooltip>
    </span>
  );
}

function Fact(props: { label: string; children: string }): ReactElement {
  return (
    <>
      <dt className={foundationsStyles.colorFactLabel}>{props.label}</dt>
      <dd className={foundationsStyles.colorFact}>{props.children}</dd>
    </>
  );
}

function ThemeColor(props: { theme: (typeof themes)[number]; path: string[] }): ReactElement {
  const { aliases, color } = resolve(props.theme.tree, props.path);

  return (
    <div className={foundationsStyles.colorTheme}>
      <div className={foundationsStyles.swatch} style={{ background: cssColor(color) }} />
      <dl className={foundationsStyles.colorFacts}>
        <Fact label="Theme">{props.theme.name}</Fact>
        {aliases.length > 0 ? <Fact label="Alias">{aliases.join(' → ')}</Fact> : null}
        <Fact label={color.colorSpace === 'display-p3' ? 'P3' : color.colorSpace}>
          {cssColor(color)}
        </Fact>
        <Fact label="OKLCH">
          {`oklch(${oklch(color.colorSpace, color.components)}${alphaPart(color)})`}
        </Fact>
        <Fact label="sRGB">{color.hex + alphaPart(color)}</Fact>
        <Fact label="Figma">{figmaHex(color) + alphaPart(color)}</Fact>
      </dl>
    </div>
  );
}

function ColorGroups(props: { groups: Group[] }): ReactElement {
  return (
    <div className={foundationsStyles.page}>
      {props.groups.map(group => (
        <section key={group} className={foundationsStyles.group}>
          <h2 className={foundationsStyles.groupTitle}>{group}</h2>
          <div className={foundationsStyles.colorRows}>
            {Object.keys(light[group]).map(key => (
              <div key={key} className={foundationsStyles.colorRow}>
                <div className={foundationsStyles.colorHead}>
                  <span className={foundationsStyles.name}>
                    {group}/{key}
                  </span>
                  <InUse entry={inUse(group, camel(key))} />
                  <p className={foundationsStyles.colorDescription}>
                    {tokenAt(themes[0].tree, [group, key]).$description}
                  </p>
                  <span className={foundationsStyles.colorCode}>
                    --hc-{group}-{key} · vars.{group}
                    {/^\d/.test(key) ? `[${key}]` : `.${camel(key)}`}
                  </span>
                </div>
                <div className={foundationsStyles.colorThemes}>
                  {themes.map(theme => (
                    <ThemeColor key={theme.name} theme={theme} path={[group, key]} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export const Backgrounds = createPreview(() => <ColorGroups groups={['bg']} />);
export const Borders = createPreview(() => <ColorGroups groups={['border']} />);
export const Text = createPreview(() => <ColorGroups groups={['text', 'link']} />);
export const Fills = createPreview(() => <ColorGroups groups={['fill', 'on']} />);
export const Accent = createPreview(() => <ColorGroups groups={['accent', 'focus']} />);
export const Meadow = createPreview(() => <ColorGroups groups={['meadow']} />);
export const Status = createPreview(() => <ColorGroups groups={['status']} />);
export const Syntax = createPreview(() => <ColorGroups groups={['syntax', 'diff']} />);
export const Charts = createPreview(() => <ColorGroups groups={['chart']} />);
export const Kbd = createPreview(() => <ColorGroups groups={['kbd']} />);
