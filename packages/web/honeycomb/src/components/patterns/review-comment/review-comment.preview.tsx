import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Stack } from '@graphql-hive/honeycomb-primitives';
import { ReviewComment } from './review-comment';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Patterns/ReviewComment';

export const Playground = createPreview({
  controls: defineControls({
    author: { type: 'text', default: 'Nadia' },
    time: { type: 'text', default: '2 hr ago' },
    children: {
      type: 'text',
      default:
        'Should this be nullable? Older clients send no pronouns and we would rather return null than an empty string.',
    },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.narrow}>
        <ReviewComment author={values.author} time={values.time}>
          {values.children}
        </ReviewComment>
      </div>
    </div>
  ),
});

/** A thread: comments 16px apart, with a long word and a comment of several paragraphs. */
export const Thread = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <Stack gap={4}>
        <ReviewComment author="Nadia" time="2 hr ago">
          Should this be nullable? Older clients send no pronouns and we would rather return null
          than an empty string.
        </ReviewComment>
        <ReviewComment author="Sam Rivera-Castellanos" time="1 hr ago">
          {
            'Agreed.\n\nThe resolver already returns null for accounts created before the field existed, see UserProfileLegacyPronounsBackfillMigration_2024_03.'
          }
        </ReviewComment>
      </Stack>
    </div>
  </div>
));
