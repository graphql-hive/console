import { useState } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { MenuTabs } from './menu-tabs';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Navigation/MenuTabs';

function Filter() {
  const [value, setValue] = useState('all');
  return (
    <MenuTabs
      value={value}
      onValueChange={setValue}
      label="Show"
      tabs={[
        { value: 'all', label: 'All' },
        { value: 'pinned', label: 'Pinned', count: 7, countChip: true },
        { value: 'places', label: 'Places', count: 11 },
      ]}
    />
  );
}

export const Playground = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Filter />
  </div>
));
