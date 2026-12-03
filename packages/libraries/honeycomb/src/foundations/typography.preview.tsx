import { createPreview, type NavPath } from 'react-foundry';
import { typography } from '@graphql-hive/design-tokens';
import * as styles from './foundations.css';

export const nav: NavPath = 'Foundations/Typography';

const kebab = (key: string) => key.replace(/[A-Z]/g, match => `-${match.toLowerCase()}`);

const SAMPLE = 'Schema checks caught 3 breaking changes this week';

export const Styles = createPreview(() => (
  <div className={styles.page}>
    <div className={styles.rows}>
      {Object.entries(typography).map(([key, textStyle]) => (
        <div key={key} className={styles.row}>
          <span className={styles.name} style={{ gridColumn: '1 / 3' }}>
            {kebab(key)}
          </span>
          <span className={styles.value}>
            {'textTransform' in textStyle ? 'uppercase' : ''}
            {'letterSpacing' in textStyle ? ` ${textStyle.letterSpacing}` : ''}
          </span>
          <p className={styles.sample} style={textStyle}>
            {SAMPLE}
          </p>
        </div>
      ))}
    </div>
  </div>
));
