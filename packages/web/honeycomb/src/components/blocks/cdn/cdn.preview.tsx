import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  cdn,
  cdnArtifacts,
  cdnCommands,
  cdnDocs,
  cdnExample,
  cdnGateways,
  cdnUrl,
  defaultGraph,
  manifestExample,
  type CdnGateway,
} from '../../../fixtures/cdn';
import { schemaProjects } from '../../../fixtures/schema';
import { CdnConnect } from './cdn-connect';
import { CdnFiles } from './cdn-files';
import { CdnNote } from './cdn-note';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/CDN';

const url = cdnUrl(defaultGraph);

function HeldConnect(): ReactElement {
  const [gateway, setGateway] = useState<CdnGateway>('hive-gateway');
  return (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.l}>
        <CdnConnect
          gateways={cdnGateways}
          gateway={gateway}
          onGatewayChange={next => setGateway(next as CdnGateway)}
          command={{
            fileName: cdn.command,
            lines: cdnCommands[gateway](url),
            copy: { label: cdn.copy, onClick: () => {} },
          }}
          docs={cdnDocs[gateway]}
          labels={cdn.connect}
        />
      </div>
    </div>
  );
}

/** Figma's Connect a gateway block, at the width it has beside the aside. */
export const Connect = createPreview({ render: () => <HeldConnect /> });

/** Figma's Fetch a file block. `contract` is a contract's graph, which has two of the four files. */
export const Files = createPreview({
  controls: defineControls({
    project: { type: 'radio', options: schemaProjects, default: 'federation' },
    contract: { type: 'boolean', default: false },
    example: { type: 'boolean', default: false },
  }),
  render: ({ project, contract, example }) => {
    const artifacts = cdnArtifacts[project];
    return (
      <div className={blockPreviewStyles.page}>
        <div className={blockPreviewStyles.width.l}>
          <CdnFiles
            example={{
              fileName: cdn.example,
              lines: cdnExample(url, artifacts[0]!.path),
              copy: { label: cdn.copy, onClick: () => {} },
            }}
            artifacts={artifacts.map(artifact => {
              const missing = contract && artifact.defaultOnly;
              return {
                id: artifact.id,
                name: artifact.name,
                description: missing ? cdn.defaultOnly : artifact.description,
                path: artifact.path,
                example:
                  artifact.example && !missing
                    ? { label: example ? cdn.hideExample : cdn.showExample, onClick: () => {} }
                    : undefined,
                copy: missing ? undefined : { label: cdn.copyUrl, onClick: () => {} },
              };
            })}
            artifactExample={
              example && !contract && project === 'federation'
                ? { fileName: cdn.exampleResponse, lines: manifestExample }
                : undefined
            }
            labels={cdn.files}
          />
        </div>
      </div>
    );
  },
});

const aside = { display: 'flex', flexDirection: 'column', gap: 16, width: 301 } as const;

/** Figma's three trays beside the page. */
export const Notes = createPreview({
  render: () => (
    <div className={blockPreviewStyles.page}>
      <div style={aside}>
        <CdnNote title={cdn.serving.title} link={{ label: cdn.serving.link, href: '#' }}>
          {cdn.serving.text('federation')}
        </CdnNote>
        <CdnNote title={cdn.token.title} link={{ label: cdn.token.link, href: '#' }}>
          {cdn.token.text}
        </CdnNote>
        <CdnNote
          title={cdn.mirror.title}
          code={cdn.mirror.url}
          copy={{ label: cdn.copy, onClick: () => {} }}
        >
          {cdn.mirror.text}
        </CdnNote>
      </div>
    </div>
  ),
});
