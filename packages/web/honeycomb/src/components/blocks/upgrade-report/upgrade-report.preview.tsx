import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  upgradeReport,
  upgradeReportErrors,
  upgradeReportTargets,
} from '../../../fixtures/upgrade-report';
import { CompositionNews } from './composition-news';
import { UpgradeReport } from './upgrade-report';
import { UpgradeReportControls } from './upgrade-report-controls';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/UpgradeReport';

const text = upgradeReport;
const noop = () => {};

function ControlsPreview({
  targets,
  run,
}: {
  targets: 'few' | 'many';
  run: boolean;
}): ReactElement {
  const [target, setTarget] = useState('production');
  return (
    <div className={blockPreviewStyles.page}>
      <UpgradeReportControls
        targets={upgradeReportTargets[targets].map(name => ({ value: name, label: name }))}
        target={target}
        onTargetChange={setTarget}
        status={text.ran.today}
        copy={{ label: text.copy, onClick: noop }}
        run={run ? { label: text.run, onClick: noop } : undefined}
        labels={{ target: text.target }}
      />
    </div>
  );
}

/** Figma's UpgradeReportControls. Past five targets the tabs become a menu. */
export const Controls = createPreview({
  controls: defineControls({
    targets: { type: 'radio', options: ['few', 'many'], default: 'few' },
    run: { type: 'boolean', default: true },
  }),
  render: values => <ControlsPreview {...values} />,
});

/** Figma's UpgradeReportBody without its side column. */
export const Report = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: ['report', 'running', 'empty', 'failed'], default: 'report' },
  }),
  render: values => (
    <div style={{ width: 847 }}>
      <UpgradeReport
        state={values.state}
        sections={[
          { kind: 'errors', label: text.fix, count: 1, errors: upgradeReportErrors.one },
          { kind: 'results', label: text.output.title, message: text.output.waiting },
          { kind: 'results', label: text.contracts.title, results: text.contracts.all },
          {
            kind: 'changes',
            label: text.contractChanges.title,
            changes: text.contractChanges.changes,
          },
        ]}
        empty={{
          title: text.empty.title,
          message: text.empty.message,
          docsLink: { label: text.empty.docs, href: '#docs' },
        }}
        failed={text.failed}
        onRetry={noop}
        labels={{ running: text.runningBlocks }}
      />
    </div>
  ),
});

/** Figma's New in Composition 2, in the aside's 301px. */
export const News = createPreview({
  render: () => (
    <div style={{ width: 301 }}>
      <CompositionNews
        label={text.news.title}
        notes={text.news.notes}
        link={{ children: text.news.link, href: '#docs' }}
      />
    </div>
  ),
});
