import { useState, type ReactElement, type ReactNode } from 'react';
import { SdlDiff, type SdlDiffResult } from '@graphql-hive/apiary/components';
import { Button, SegmentedControl, type ButtonAction } from '@graphql-hive/honeycomb-primitives';
import { schemaDiffStyles as styles } from './schema-diff.css';

export type SchemaDiffView = 'diff' | 'full';

export type SchemaDiffProps = {
  /** The old schema as SDL text. */
  before: string;
  /** The new schema as SDL text. */
  after: string;
  view: SchemaDiffView;
  onViewChange: (view: SchemaDiffView) => void;
  /** What is compared: "5d07af2 on Composition 1 → Composition 2". */
  title: ReactNode;
  /** The line beside the title, from what the comparison found: "2 added, 2 removed". */
  summary?: (result: { added: number; removed: number }) => ReactNode;
  /** A quiet button at the end of the bar: Download. */
  download?: Pick<ButtonAction, 'label' | 'onClick' | 'disabled'>;
  /**
   * Makes the lines selectable. Called with the schema coordinate of the selected line, such as
   * "User.pronouns", or nothing for a line that has none.
   */
  onSelect?: (coordinate: string | undefined) => void;
  /** The height of the lines under the bar, in px or any CSS length. */
  height?: number | string;
  labels: {
    /** Names the Diff or Full schema switch for assistive technology. */
    view: string;
    diff: string;
    full: string;
    /** In place of the lines when the schemas are too large to compare. */
    tooLarge: string;
  };
};

/**
 * Figma's SchemaDiff: what changed between two schemas, with a bar that says what is compared and
 * switches between the changes and the whole new schema. The lines are Apiary's `SdlDiff`.
 */
export function SchemaDiff({
  before,
  after,
  view,
  onViewChange,
  title,
  summary,
  download,
  onSelect,
  height = 320,
  labels,
}: SchemaDiffProps): ReactElement {
  const [result, setResult] = useState<SdlDiffResult>();

  return (
    <div className={styles.root}>
      <div className={styles.bar}>
        <span className={styles.title}>{title}</span>
        <span className={styles.summary}>
          {summary && result && result.kind !== 'too-large' ? summary(result) : null}
        </span>
        <SegmentedControl
          size="sm"
          aria-label={labels.view}
          value={view}
          onValueChange={value => onViewChange(value as SchemaDiffView)}
          options={[
            { value: 'diff', label: labels.diff },
            { value: 'full', label: labels.full },
          ]}
        />
        {download ? (
          <Button variant="ghost" size="sm" onClick={download.onClick} disabled={download.disabled}>
            {download.label}
          </Button>
        ) : null}
      </div>
      <div className={styles.body}>
        <SdlDiff
          before={before}
          after={after}
          view={view}
          height={height}
          tooLarge={labels.tooLarge}
          onSelect={onSelect ? row => onSelect(row.coordinate) : undefined}
          onResult={setResult}
        />
      </div>
    </div>
  );
}
