import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { CodeBlock, useCopied } from '@graphql-hive/honeycomb-primitives';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/CodeBlock';

const samples = {
  command: ['hive schema:publish --target "acme/storefront-api/staging" schema.graphql'],
  'several lines': [
    'hive schema:check \\',
    '  --target "acme/storefront-api/staging" \\',
    '  --github \\',
    '  schema.graphql',
  ],
  'a long line': [
    'hive schema:publish --target "acme/a-project-with-a-long-name/a-target-with-a-long-name" --service inventory --url https://inventory.internal.example.com/graphql schema.graphql',
  ],
};

/** Copy says Copied for a moment. A long line scrolls inside the block. */
export const Playground = createPreview({
  controls: defineControls({
    lines: {
      type: 'radio',
      options: Object.keys(samples) as (keyof typeof samples)[],
      default: 'command',
    },
    fileName: { type: 'text', default: 'Terminal' },
    copy: { type: 'boolean', default: true },
  }),
  render: function Render(values) {
    const [copied, markCopied] = useCopied(1500);
    return (
      <div className={foundationsStyles.page}>
        <div style={{ width: 760, maxWidth: '100%' }}>
          <CodeBlock
            fileName={values.fileName}
            lines={samples[values.lines]}
            copy={
              values.copy
                ? {
                    label: copied ? 'Copied' : 'Copy',
                    onClick: () => {
                      markCopied(true);
                    },
                  }
                : undefined
            }
          />
        </div>
      </div>
    );
  },
});
