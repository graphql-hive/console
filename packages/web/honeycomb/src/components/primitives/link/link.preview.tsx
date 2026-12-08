import { createPreview, type NavPath } from 'react-foundry';
import { Stack } from '../../layouts/stack/stack';
import { Text } from '../text/text';
import { Link } from './link';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Link';

export const Kinds = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Stack gap={4}>
      <div>
        <Link kind="internal" href="#checks">
          View all checks
        </Link>
      </div>
      <div>
        <Link kind="external" href="https://the-guild.dev/graphql/hive/docs">
          How schema checks work
        </Link>
      </div>
      <div>
        <Link kind="add" href="#new">
          Add a target
        </Link>
      </div>
      <div>
        <Link kind="back" href="#checks">
          All checks
        </Link>
      </div>
    </Stack>
  </div>
));

export const Inline = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Text variant="body" render={<p />}>
      This target has no schema yet.{' '}
      <Link kind="inline" href="#publish">
        Publish one
      </Link>{' '}
      to see checks here.
    </Text>
  </div>
));
