import { useState, type ReactElement, type ReactNode } from 'react';
import {
  SdlDiff,
  SdlViewer,
  type SdlDiffResult,
  type SdlMessage,
} from '@graphql-hive/apiary/components';
import { Button, SegmentedControl, type ButtonAction } from '@graphql-hive/honeycomb-primitives';
import { schemaDiffStyles as styles } from './schema-diff.css';

export type SchemaDiffView = 'diff' | 'full';

export type SchemaDiffProps = {
  /** The old schema as SDL text. Leave it out to show `after` alone. */
  before?: string;
  /** The new schema as SDL text. */
  after: string;
  view: SchemaDiffView;
  onViewChange: (view: SchemaDiffView) => void;
  /** What is compared: "5d07af2 on Composition 1 → Composition 2". */
  title: ReactNode;
  /**
   * The line beside the title: a function of what the comparison found, "2 added, 2 removed", or
   * the text itself, "1 warning, no errors".
   */
  summary?: ReactNode | ((result: { added: number; removed: number }) => ReactNode);
  /**
   * Over the lines, for schemas that differ only in order or formatting. `after` then shows in
   * full with nothing marked.
   */
  notice?: ReactNode;
  /**
   * Rows under lines of `after`, such as policy warnings. The schema then shows in full, with no
   * Diff or Full schema switch.
   */
  messages?: readonly SdlMessage[];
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
 * switches between the changes and the whole new schema. The lines are Apiary's `SdlDiff`, or its
 * `SdlViewer` when the schema carries `messages`.
 */
export function SchemaDiff({
  before,
  after,
  view,
  onViewChange,
  title,
  summary,
  notice,
  messages,
  download,
  onSelect,
  height = 320,
  labels,
}: SchemaDiffProps): ReactElement {
  const [result, setResult] = useState<SdlDiffResult>();
  const alone = notice !== undefined || messages !== undefined || before === undefined;
  // Figma's unchanged view: with nothing to compare, Diff and Full schema show the same lines.
  const switchable = !alone && result?.kind !== 'unchanged';
  const line =
    typeof summary === 'function'
      ? result && result.kind !== 'too-large'
        ? summary(result)
        : null
      : summary;

  return (
    <div className={styles.root}>
      <div className={styles.bar}>
        <span className={styles.title}>{title}</span>
        <span className={styles.summary}>{line}</span>
        {switchable ? (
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
        ) : null}
        {download ? (
          <Button variant="ghost" size="sm" onClick={download.onClick} disabled={download.disabled}>
            {download.label}
          </Button>
        ) : null}
      </div>
      {notice ? <p className={styles.notice}>{notice}</p> : null}
      <div className={styles.body}>
        {messages ? (
          <SdlViewer sdl={after} format={false} messages={messages} height={height} />
        ) : (
          <SdlDiff
            before={alone ? after : before}
            after={after}
            view={view}
            height={height}
            tooLarge={labels.tooLarge}
            onSelect={onSelect ? row => onSelect(row.coordinate) : undefined}
            onResult={setResult}
          />
        )}
      </div>
    </div>
  );
}
