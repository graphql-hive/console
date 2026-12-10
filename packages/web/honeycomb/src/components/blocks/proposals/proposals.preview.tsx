import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  proposal,
  proposalChecks,
  proposalRows,
  proposals,
  proposalsBlockLabels,
  proposalScenes,
  proposalThreads,
  stageStatus,
} from '../../../fixtures/proposals';
import { schemaProjects } from '../../../fixtures/schema';
import { ProposalChecks } from './proposal-checks';
import { ProposalComments } from './proposal-comments';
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
