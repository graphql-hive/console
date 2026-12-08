import { createPreview, type NavPath } from 'react-foundry';
import { Textarea } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../../forms/field/field';
import { Stack } from '../../layouts/stack/stack';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Textarea';

export const States = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <Stack gap={6}>
        <Field label="Your feedback">
          <Textarea defaultValue="The schema search loses my filter when I go back to the list." />
        </Field>
        <Field label="Your feedback">
          <Textarea placeholder="What would make Hive better for you?" />
        </Field>
        <Field label="Your feedback" error="Tell us a little more, at least 10 characters.">
          <Textarea defaultValue="Search" />
        </Field>
        <Field label="Public key">
          <Textarea
            readOnly
            defaultValue="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIExampleOnlyNotARealKey"
          />
        </Field>
      </Stack>
    </div>
  </div>
));
