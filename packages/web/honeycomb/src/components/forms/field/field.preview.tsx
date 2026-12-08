import { createPreview, type NavPath } from 'react-foundry';
import { Row } from '../../layouts/row/row';
import { Stack } from '../../layouts/stack/stack';
import { Input } from '../../primitives/input/input';
import { Text } from '../../primitives/text/text';
import { Toggle } from '../../primitives/toggle/toggle';
import { Field } from './field';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/Field';

export const States = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <Stack gap={6}>
        <Field label="Label only">
          <Input defaultValue="products" />
        </Field>
        <Field label="With help" help="One line that says what goes here.">
          <Input defaultValue="products" />
        </Field>
        <Field label="With an error" error="The error replaces the help line.">
          <Input defaultValue="products" />
        </Field>
      </Stack>
    </div>
  </div>
));

export const AroundAnotherControl = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <Field label="Email digest" help="A summary of schema changes, every Monday.">
        <Row gap={2}>
          <Toggle defaultChecked />
          <Text variant="body-dense">Send it to me</Text>
        </Row>
      </Field>
    </div>
  </div>
));
