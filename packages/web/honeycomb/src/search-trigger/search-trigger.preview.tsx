import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Text } from '../text/text';
import { SearchTrigger } from './search-trigger';
import * as foundations from '../foundations/foundations.css';
import * as preview from './search-trigger.preview.css';

export const nav: NavPath = 'Navigation/SearchTrigger';

function Toggling({ label, keys }: { label: string; keys?: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className={preview.field}>
        <SearchTrigger keys={keys} aria-expanded={open} onClick={() => setOpen(!open)}>
          {label}
        </SearchTrigger>
      </div>
      <Text tone="tertiary">The command menu is {open ? 'open' : 'closed'}.</Text>
    </>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    label: { type: 'text', default: 'Search or jump to…' },
    keys: { type: 'text', default: '⌘ K' },
  }),
  render: values => (
    <div className={foundations.page}>
      <Toggling
        label={values.label}
        keys={values.keys.trim() ? values.keys.trim().split(/\s+/) : undefined}
      />
    </div>
  ),
});
