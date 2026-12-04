import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Link } from '../link/link';
import { BlockMessage } from './block-message';
import * as foundations from '../foundations/foundations.css';

export const nav: NavPath = 'Feedback/BlockMessage';

export const Playground = createPreview({
  controls: defineControls({
    kind: {
      type: 'radio',
      options: ['empty', 'error', 'no-access', 'unavailable'],
      default: 'empty',
    },
    icon: { type: 'boolean', default: true },
    children: { type: 'text', default: 'Thanks. Your feedback is on its way to The Guild.' },
    action: { type: 'text', default: 'Send more' },
  }),
  render: values => (
    <div className={foundations.page}>
      <div className={foundations.narrow}>
        <BlockMessage
          kind={values.kind}
          icon={values.kind === 'empty' ? values.icon : undefined}
          action={values.action ? <Link href="#">{values.action}</Link> : undefined}
        >
          {values.children}
        </BlockMessage>
      </div>
    </div>
  ),
});
