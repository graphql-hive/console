import { createPreview, type NavPath } from 'react-foundry';
import { radius, space, vars } from '@graphql-hive/design-tokens';
import * as styles from './foundations.css';

export const nav: NavPath = 'Foundations/Layout';

export const Spacing = createPreview(() => (
  <div className={styles.page}>
    <div className={styles.rows}>
      {Object.entries(space)
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([step, px]) => (
          <div key={step} className={styles.barRow}>
            <span className={styles.name}>space/{step}</span>
            <div
              className={styles.bar}
              style={{ width: vars.space[Number(step) as keyof typeof vars.space] }}
            />
            <span className={styles.value}>{px}px</span>
          </div>
        ))}
    </div>
  </div>
));

export const Radius = createPreview(() => (
  <div className={styles.page}>
    <div className={styles.tiles}>
      {Object.entries(radius).map(([key, px]) => (
        <div
          key={key}
          className={`${styles.tile} ${styles.radiusTile}`}
          style={{ borderRadius: vars.radius[key as keyof typeof vars.radius] }}
        >
          <span className={styles.name}>radius/{key}</span>
          <span className={styles.value}>{px}px</span>
        </div>
      ))}
    </div>
  </div>
));

export const Shadows = createPreview(() => (
  <div className={styles.page}>
    <div className={styles.tiles}>
      {Object.entries(vars.shadow).map(([key, reference]) => (
        <div
          key={key}
          className={styles.tile}
          style={{ borderRadius: vars.radius.lg, boxShadow: reference }}
        >
          <span className={styles.name}>shadow/{key}</span>
        </div>
      ))}
    </div>
  </div>
));
