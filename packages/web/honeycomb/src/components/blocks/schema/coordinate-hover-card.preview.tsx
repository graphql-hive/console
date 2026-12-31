import { createPreview, type NavPath } from 'react-foundry';
import { CoordinateHoverCard } from './coordinate-hover-card';
import { typePagePreviewStyles as styles } from './type-page.preview.css';

export const nav: NavPath = 'Blocks/CoordinateHoverCard';

/** Figma's CoordinateHoverCard for User.email, on the panel a Popover gives it. */
export const Playground = createPreview({
  render: () => (
    <div className={styles.card}>
      <CoordinateHoverCard
        overline="Field · Defined in"
        subgraphs={['users']}
        coordinate="User.email"
        body="In 212.0K requests from 7 clients in the last 7 days. 2.1% of resolutions returned an error."
        metadata={['owner: accounts', 'pii: email']}
        operations={[
          { hash: '02be', name: 'MemberList', requests: '148.2K' },
          { hash: 'a41c', name: 'AccountMenu', requests: '51.0K' },
        ]}
        links={[
          { href: '#type', children: 'Open the type' },
          { href: '#try', children: 'Try it' },
        ]}
      />
    </div>
  ),
});
