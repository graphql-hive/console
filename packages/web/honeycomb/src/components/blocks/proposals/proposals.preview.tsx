import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  newSubgraphDraft,
  proposal,
  proposalChecks,
  proposalEditor,
  proposalRows,
  proposals,
  proposalsBlockLabels,
  proposalScenes,
  proposalThreads,
  stageStatus,
} from '../../../fixtures/proposals';
import { schemaProjects } from '../../../fixtures/schema';
import { SubgraphPicker } from '../history/subgraph-picker';
import { NewSubgraphFields } from './new-subgraph-fields';
import { ProposalChecks } from './proposal-checks';
import { ProposalComments } from './proposal-comments';
import { ProposalDetails } from './proposal-details';
import { ProposalsBlock } from './proposals-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/Proposals';

const listStates = ['list', 'nothing matches', 'loading'] as const;

/** Figma's Proposals block. Its Filter row is the screen's to pass, so it is left out here. */
export const List = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: listStates, default: 'list' },
    project: { type: 'radio', options: schemaProjects, default: 'federation' },
  }),
  render: ({ state, project }) => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.full}>
        <ProposalsBlock
          state={state === 'loading' ? 'loading' : 'list'}
          proposals={
            state === 'nothing matches'
              ? []
              : proposalRows.map(row => ({ ...row, stage: stageStatus[row.stage], href: '#' }))
          }
          showing={proposals.showing.latest(proposalRows.length)}
          onLoadMore={() => {}}
          empty={{
            message: proposals.nothingMatches.message,
            action: { label: proposals.nothingMatches.action, onClick: () => {} },
          }}
          labels={proposalsBlockLabels(project)}
        />
      </div>
    </div>
  ),
});

/** Figma's Checks on this proposal, at the width it has beside the aside. */
export const Checks = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: ['default', 'loading'], default: 'default' },
    project: { type: 'radio', options: schemaProjects, default: 'federation' },
  }),
  render: ({ state, project }) => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.l}>
        <ProposalChecks
          state={state}
          checks={proposalChecks(proposalScenes['ready for review']).map(check => ({
            ...check,
            href: '#',
          }))}
          note={proposal.checksNote(project)}
          labels={proposal.checksTab(project)}
        />
      </div>
    </div>
  ),
});

const words = proposal.comments;
const rail = { width: '23.75rem' } as const;

/** Figma's Comments tray, at the width of the rail beside a proposal's diff. Held still here. */
export const Comments = createPreview({
  controls: defineControls({
    state: {
      type: 'radio',
      options: ['threads', 'line changed', 'none', 'view only'],
      default: 'threads',
    },
  }),
  render: ({ state }) => {
    const threads =
      state === 'none' ? [] : proposalThreads[state === 'line changed' ? 'fullName' : 'pronouns'];
    return (
      <div className={blockPreviewStyles.page}>
        <div style={rail}>
          <ProposalComments
            threads={threads.map(thread => ({
              id: thread.id,
              coordinate: thread.coordinate,
              place: words.place('users'),
              comments: thread.comments,
              outdated: thread.outdated,
              resolved: thread.resolved
                ? {
                    summary: words.resolved(thread.comments.length),
                    show: { label: words.show, onClick: () => {} },
                  }
                : undefined,
              composer:
                state === 'view only' || thread.resolved
                  ? undefined
                  : {
                      value: '',
                      onValueChange: () => {},
                      label: words.reply,
                      submit: { label: words.reply, onClick: () => {} },
                      resolve: { label: words.resolve, onClick: () => {} },
                    },
            }))}
            count={threads.length > 0 ? threads.length : undefined}
            note={
              state === 'none'
                ? words.none
                : state === 'view only'
                  ? words.viewOnly
                  : state === 'line changed'
                    ? words.outdated
                    : undefined
            }
            labels={{ title: words.title }}
          />
        </div>
      </div>
    );
  },
});

const detailStates = ['empty', 'filled', 'no title', 'read only'] as const;

function HeldDetails({ state }: { state: (typeof detailStates)[number] }): ReactElement {
  const filled = state === 'filled' || state === 'read only';
  const [title, setTitle] = useState(filled ? newSubgraphDraft.title : '');
  const [description, setDescription] = useState(filled ? newSubgraphDraft.description : '');
  return (
    <div className={blockPreviewStyles.page}>
      <div style={rail}>
        <ProposalDetails
          title={title}
          onTitleChange={setTitle}
          description={description}
          onDescriptionChange={setDescription}
          titleError={state === 'no title' && !title.trim() ? proposalEditor.needsTitle : undefined}
          readOnly={state === 'read only'}
          labels={proposalEditor.details}
        />
      </div>
    </div>
  );
}

/** Figma's Details tray, at the width of the rail beside a proposal's editor. */
export const Details = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: detailStates, default: 'empty' },
  }),
  render: ({ state }) => <HeldDetails key={state} state={state} />,
});

function HeldNewSubgraph({ taken }: { taken: boolean }): ReactElement {
  const [name, setName] = useState(taken ? 'users' : newSubgraphDraft.name);
  const [url, setUrl] = useState(newSubgraphDraft.url);
  const [value, setValue] = useState('new');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  return (
    <div className={blockPreviewStyles.page}>
      <div style={rail}>
        <SubgraphPicker
          count={15}
          subgraphs={[
            { id: 'users', name: 'users', tag: proposalEditor.tags.edited },
            {
              id: 'new',
              name: name || proposalEditor.newSubgraph('federation'),
              tag: proposalEditor.tags.added,
            },
          ]}
          unchanged={{
            label: proposalEditor.notChanged(2),
            subgraphs: [
              { id: 'catalog', name: 'catalog' },
              { id: 'orders', name: 'orders' },
            ],
            open,
            onOpenChange: setOpen,
          }}
          value={value}
          onValueChange={setValue}
          search={{ value: query, onValueChange: setQuery }}
          add={{ label: proposalEditor.newSubgraph('federation'), onClick: () => setValue('new') }}
          labels={proposal.picker('federation')}
        >
          {value === 'new' ? (
            <NewSubgraphFields
              name={name}
              onNameChange={setName}
              url={url}
              onUrlChange={setUrl}
              nameError={name === 'users' ? proposalEditor.nameTaken('federation') : undefined}
              labels={proposalEditor.fields('federation')}
            />
          ) : null}
        </SubgraphPicker>
      </div>
    </div>
  );
}

/** Figma's Subgraphs tray while a proposal adds a subgraph: the picker's New subgraph link, with the new subgraph's fields under it. The search is held still here. */
export const NewSubgraph = createPreview({
  controls: defineControls({
    taken: { type: 'boolean', default: false },
  }),
  render: ({ taken }) => <HeldNewSubgraph key={String(taken)} taken={taken} />,
});
