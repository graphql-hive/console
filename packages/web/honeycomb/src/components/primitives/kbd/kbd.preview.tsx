import { createPreview, type NavPath } from 'react-foundry';
import { Row } from '../../layouts/row/row';
import { Stack } from '../../layouts/stack/stack';
import { Text } from '../text/text';
import { Kbd, KeyCombo } from './kbd';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Kbd';

export const Sizes = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={4}>
      <Row gap={1}>
        <Kbd>⌘</Kbd>
        <Kbd>K</Kbd>
        <Kbd>Esc</Kbd>
        <Kbd>Enter</Kbd>
      </Row>
      <Row gap={1}>
        <Kbd size="sm">⌘</Kbd>
        <Kbd size="sm">K</Kbd>
        <Kbd size="sm">Esc</Kbd>
        <Kbd size="sm">Enter</Kbd>
      </Row>
    </Stack>
  </div>
));

export const Combos = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={4}>
      <Row gap={4}>
        <KeyCombo keys={['K']} />
        <KeyCombo keys={['⌘', 'K']} />
        <KeyCombo keys={['⌘', '⇧', 'P']} />
        <KeyCombo keys={['G', 'O']} then="then" />
      </Row>
      <Row gap={4}>
        <KeyCombo size="sm" keys={['⌘', 'K']} />
        <KeyCombo size="sm" keys={['G', 'O']} then="then" />
        <Text variant="body-dense" tone="secondary">
          Small, as in a menu row
        </Text>
      </Row>
    </Stack>
  </div>
));
