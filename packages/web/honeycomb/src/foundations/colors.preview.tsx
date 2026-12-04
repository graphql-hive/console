import type { ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { colors, vars } from '@graphql-hive/design-tokens';
import { Link } from '../link/link';
import { Tooltip } from '../tooltip/tooltip';
import { colorsInUse, type InUse as InUseEntry } from './colors-in-use';
import * as styles from './foundations.css';

export const nav: NavPath = 'Foundations/Colors';

type Group = keyof typeof colors.light;

const kebab = (key: string) => key.replace(/[A-Z]/g, match => `-${match.toLowerCase()}`);

const inUse = (group: Group, key: string) =>
  (colorsInUse[group] as Record<string, InUseEntry> | undefined)?.[key];

function InUse(props: { entry: InUseEntry | undefined }): ReactElement | null {
  if (!props.entry) return null;
  const { preview, look } = props.entry;
  const [component, name] = preview.split('/').slice(1);

  return (
    <span className={styles.inUse}>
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
        <Link href={import.meta.env.BASE_URL + preview}>In use</Link>
      </Tooltip>
    </span>
  );
}

function ColorGroups(props: { groups: Group[] }): ReactElement {
  return (
    <div className={styles.page}>
      {props.groups.map(group => (
        <section key={group} className={styles.group}>
          <h2 className={styles.groupTitle}>{group}</h2>
          <div className={styles.rows}>
            {Object.entries(vars[group]).map(([key, reference]) => (
              <div key={key} className={styles.colorRow}>
                <div className={styles.swatch} style={{ background: reference }} />
                <span className={styles.name}>
                  {group}/{kebab(key)}
                </span>
                <span className={styles.value}>
                  {(colors.light[group] as Record<string, string>)[key]}
                  <br />
                  {(colors.dark[group] as Record<string, string>)[key]}
                </span>
                <InUse entry={inUse(group, key)} />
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
