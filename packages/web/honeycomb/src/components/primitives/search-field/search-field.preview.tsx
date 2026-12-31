import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { SearchField, type SearchFieldProps } from '@graphql-hive/honeycomb-primitives';
import { clearLabel } from '../../../fixtures/labels';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { searchFieldPreviewStyles } from './search-field.preview.css';

export const nav: NavPath = 'Primitives/SearchField';

function Field(props: Omit<SearchFieldProps, 'value' | 'onValueChange' | 'label' | 'clearLabel'>) {
  const [value, setValue] = useState('');
  return (
    <SearchField
      {...props}
      value={value}
      onValueChange={setValue}
      label="Search"
      clearLabel={clearLabel}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    variant: { type: 'radio', options: ['plain', 'inset', 'raised', 'bar'], default: 'inset' },
    count: { type: 'boolean', default: false },
    shortcut: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={searchFieldPreviewStyles.width}>
        <Field
          variant={values.variant}
          placeholder="Search…"
          count={values.count ? '1 of 3' : undefined}
          shortcut={values.shortcut ? ['⌘', 'K'] : undefined}
        />
      </div>
    </div>
  ),
});

export const Variants = createPreview(() => (
  <div className={foundationsStyles.page}>
    {(['plain', 'inset', 'raised', 'bar'] as const).map(variant => (
      <div key={variant} className={searchFieldPreviewStyles.width}>
        <Field variant={variant} placeholder={`Search… (${variant})`} />
      </div>
    ))}
  </div>
));
