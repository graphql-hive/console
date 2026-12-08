import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { DropdownButton } from '../../navigation/dropdown-button/dropdown-button';
import { SegmentedControl } from '../../primitives/segmented-control/segmented-control';
import { Text } from '../../primitives/text/text';
import { ControlsRow } from './controls-row';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Layouts/ControlsRow';

export const Playground = createPreview({
  controls: defineControls({
    trailing: {
      type: 'radio',
      options: ['view switcher', 'status line', 'none'],
      default: 'view switcher',
    },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.reading}>
        <ControlsRow
          leading={
            <>
              <DropdownButton size="sm" icon="graph">
                API schema
              </DropdownButton>
              <DropdownButton size="sm" icon="calendar-blank">
                Last 7 days
              </DropdownButton>
            </>
          }
          trailing={
            values.trailing === 'view switcher' ? (
              <SegmentedControl
                aria-label="View"
                defaultValue="sdl"
                options={[
                  { value: 'sdl', label: 'SDL' },
                  { value: 'types', label: 'Types' },
                ]}
              />
            ) : values.trailing === 'status line' ? (
              <Text variant="body-dense" tone="tertiary">
                Compared with 3–9 Nov · Updated 2 min ago
              </Text>
            ) : undefined
          }
        />
      </div>
    </div>
  ),
});
