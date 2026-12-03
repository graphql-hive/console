import { createPreview, type NavPath } from 'react-foundry';
import * as styles from './theme.css';

export const nav: NavPath = 'Foundations/Theme';

export const Tokens = createPreview(() => (
  <div className={styles.card}>
    <div className={styles.swatch} />
    <h2 className={styles.title}>Tokens are wired up</h2>
    <p className={styles.note}>
      This card takes its surface, shadow, type and spacing from the design tokens. Toggle the theme
      and every one of them should change.
    </p>
  </div>
));
