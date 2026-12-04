import { useState } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { MenuTab, MenuTabs } from './menu-tabs';
import * as foundations from '../foundations/foundations.css';

export const nav: NavPath = 'Floating/MenuTabs';

function Filter() {
  const [value, setValue] = useState('all');
  return (
    <MenuTabs value={value} onValueChange={setValue} label="Show">
      <MenuTab value="all">All</MenuTab>
      <MenuTab value="pinned" count={7} countChip>
        Pinned
      </MenuTab>
      <MenuTab value="places" count={11}>
        Places
      </MenuTab>
    </MenuTabs>
  );
}

export const Playground = createPreview(() => (
  <div className={foundations.page}>
    <Filter />
  </div>
));
