import type { ReactElement, ReactNode } from 'react';
import { Button, SegmentedControl, type ButtonAction } from '@graphql-hive/honeycomb-primitives';
import { ControlsRow } from '../../layouts/controls-row/controls-row';
import { DropdownButton } from '../../navigation/dropdown-button/dropdown-button';
import { upgradeReportStyles as styles } from './upgrade-report.css';

/** Past this many targets the tabs become a menu. */
const MOST_TABS = 5;

export type UpgradeReportTarget = {
  value: string;
  /** The target's name. */
  label: string;
};

export type UpgradeReportControlsProps = {
  /** The project's targets, the ones that fail first. */
  targets: readonly UpgradeReportTarget[];
  /** The target the report is for. */
  target: string;
  onTargetChange: (target: string) => void;
  /** When the report ran, or that it is running: "Ran today 14:02". */
  status?: ReactNode;
  /** Copy subgraphs JSON. */
  copy?: Pick<ButtonAction, 'label' | 'onClick'>;
  /** Run again. Leave it out where there is nothing to run. */
  run?: Pick<ButtonAction, 'label' | 'onClick' | 'disabled'>;
  labels: {
    /** Names the target switch for assistive technology: "Target". */
    target: string;
  };
};

/**
 * Figma's UpgradeReportControls: which target the report is for, when it ran, and running it
 * again. It goes in the page layout's `bar`.
 */
export function UpgradeReportControls({
  targets,
  target,
  onTargetChange,
  status,
  copy,
  run,
  labels,
}: UpgradeReportControlsProps): ReactElement {
  const current = targets.find(entry => entry.value === target);

  return (
    <ControlsRow
      leading={
        targets.length > MOST_TABS ? (
          <DropdownButton
            size="sm"
            aria-label={labels.target}
            items={targets.map(entry => ({
              label: entry.label,
              selected: entry.value === target,
              onSelect: () => onTargetChange(entry.value),
            }))}
          >
            {current?.label}
          </DropdownButton>
        ) : (
          <SegmentedControl
            size="sm"
            aria-label={labels.target}
            value={target}
            onValueChange={onTargetChange}
            options={targets.map(entry => ({ value: entry.value, label: entry.label }))}
          />
        )
      }
      trailing={
        <>
          {status ? <span className={styles.status}>{status}</span> : null}
          {copy ? (
            <Button size="sm" onClick={copy.onClick}>
              {copy.label}
            </Button>
          ) : null}
          {run ? (
            <Button size="sm" onClick={run.onClick} disabled={run.disabled}>
              {run.label}
            </Button>
          ) : null}
        </>
      }
    />
  );
}
