import { createPreview, type NavPath } from 'react-foundry';
import { radius, space, vars } from '@graphql-hive/design-tokens';
import { foundationsStyles } from './foundations.css';

export const nav: NavPath = 'Foundations/Scale';

export const Spacing = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.rows}>
      {Object.entries(space)
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([step, px]) => (
          <div key={step} className={foundationsStyles.barRow}>
            <span className={foundationsStyles.name}>space/{step}</span>
            <div
              className={foundationsStyles.bar}
              style={{ width: vars.space[Number(step) as keyof typeof vars.space] }}
            />
            <span className={foundationsStyles.value}>{px}px</span>
          </div>
        ))}
    </div>
  </div>
));

export const Radius = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.tiles}>
      {Object.entries(radius).map(([key, px]) => (
        <div
          key={key}
          className={`${foundationsStyles.tile} ${foundationsStyles.radiusTile}`}
          style={{ borderRadius: vars.radius[key as keyof typeof vars.radius] }}
        >
          <span className={foundationsStyles.name}>radius/{key}</span>
          <span className={foundationsStyles.value}>{px}px</span>
        </div>
      ))}
    </div>
  </div>
));

export const Shadows = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.tiles}>
      {Object.entries(vars.shadow).map(([key, reference]) => (
        <div
          key={key}
          className={foundationsStyles.tile}
          style={{ borderRadius: vars.radius.lg, boxShadow: reference }}
        >
          <span className={foundationsStyles.name}>shadow/{key}</span>
        </div>
      ))}
    </div>
  </div>
));
