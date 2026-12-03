import { createPreview, type NavPath } from 'react-foundry';
import { Row } from '../row/row';
import { Stack } from '../stack/stack';
import { Kbd } from './kbd';
import * as foundations from '../foundations/foundations.css';

export const nav: NavPath = 'Labels/Kbd';

export const Sizes = createPreview(() => (
  <div className={foundations.page}>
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
