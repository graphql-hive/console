import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { scope } from '../../../theme/scope';
import { PickerRow } from './picker-row';

export const nav: NavPath = 'Bricks/Picker Row';

const frame = { display: 'flex', flexDirection: 'column', gap: 1, width: 320, padding: 8 } as const;

export const Playground = createPreview({
  controls: defineControls({
    name: { type: 'text', default: 'productPage' },
    detail: { type: 'text', default: 'query' },
    end: { type: 'text', default: '' },
    active: { type: 'boolean', default: false },
    action: { type: 'boolean', default: false },
  }),
  render: ({ name, detail, end, active, action }) => (
    <div {...scope} style={frame}>
      <PickerRow
        name={name}
        detail={detail}
        end={end || undefined}
        active={active}
        onClick={() => {}}
        action={
          action ? (
            <Button
              iconOnly
              variant="ghost"
              size="xs"
              icon="trash"
              label={`Delete ${name}`}
              onClick={() => {}}
            />
          ) : undefined
        }
      />
    </div>
  ),
});

// The button shows while its row is hovered or holds the focus, and is a tab stop of its own.
export const WithAction = createPreview(() => (
  <div {...scope} style={frame}>
    {['productPage', 'search', 'orderUpdated'].map(name => (
      <PickerRow
        key={name}
        name={name}
        detail="query"
        onClick={() => {}}
        action={
          <Button
            iconOnly
            variant="ghost"
            size="xs"
            icon="trash"
            label={`Delete ${name}`}
            onClick={() => {}}
          />
        }
      />
    ))}
    <PickerRow name="cart" detail="200, 48 ms" end="4 min ago" onClick={() => {}} />
  </div>
));
