import { useState, type ComponentPropsWithoutRef, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  drawnTypes,
  typeFieldEntries,
  typeFieldsLabels,
  typePages,
} from '../../../fixtures/schema-types';
import { TypeFields } from './type-fields';
import { typePagePreviewStyles as styles } from './type-page.preview.css';

export const nav: NavPath = 'Blocks/TypeFields';

const types = drawnTypes.filter(name => name !== 'Money');

type SelectAnchorProps = ComponentPropsWithoutRef<'a'> & { onSelect: () => void };

/** A row's link outside a router: it selects the row and leaves the address alone. */
function SelectAnchor({ onSelect, children, ...props }: SelectAnchorProps): ReactElement {
  return (
    <a
      {...props}
      onClick={event => {
        event.preventDefault();
        onSelect();
      }}
    >
      {children}
    </a>
  );
}

type Values = { type: string; verdicts: boolean; usage: boolean; loading: boolean };

function Fields({ type, verdicts, usage, loading }: Values) {
  const page = typePages[type]!;
  const [selected, setSelected] = useState<string | undefined>(page.fields[1]?.name);
  const [descriptions, setDescriptions] = useState(false);
  const [inaccessible, setInaccessible] = useState(false);
  const fields = typeFieldEntries(page, {
    usage,
    verdicts,
    selected,
    link: id => ({
      href: `#${id ?? ''}`,
      render: <SelectAnchor onSelect={() => setSelected(id)} />,
    }),
  });
  return (
    <div className={styles.content}>
      <TypeFields
        labels={typeFieldsLabels(page.rows)}
        fields={fields}
        metrics={page.resolves}
        metadata={page.resolves}
        sort={usage ? { key: 'requests', direction: 'desc' } : undefined}
        descriptions={
          page.fields.some(field => field.description)
            ? { on: descriptions, onChange: setDescriptions }
            : undefined
        }
        inaccessible={
          page.fields.some(field => field.hidden)
            ? { on: inaccessible, onChange: setInaccessible }
            : undefined
        }
        loading={loading}
      />
    </div>
  );
}

/**
 * Figma's Block / Fields at the content column's 980px. A row is a link that selects it; the
 * selected row clears on a second click. `verdicts` off is a target with Conditional Breaking
 * Changes off, and `usage` off is one that reports no traffic. Sorting is the host's job, so the
 * headings do nothing here.
 */
export const Playground = createPreview({
  controls: defineControls({
    type: { type: 'radio', options: types, default: 'User' },
    verdicts: { type: 'boolean', default: true },
    usage: { type: 'boolean', default: true },
    loading: { type: 'boolean', default: false },
  }),
  render: values => <Fields key={values.type} {...values} />,
});
