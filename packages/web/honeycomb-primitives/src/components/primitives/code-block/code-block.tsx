import { Fragment, type ReactElement } from 'react';
import { Button } from '../button/button';
import { codeBlockStyles } from './code-block.css';

export type CodeBlockProps = {
  /** What the code is or where it goes: "Terminal", "schema.graphql". */
  fileName: string;
  /** The code, one entry a line. */
  lines: readonly string[];
  /** The copy button. The host copies, and can pass "Copied" as the label for a moment after. */
  copy?: { label: string; onClick: () => void };
};

/** A few lines of code to read or copy, such as a CLI command, with line numbers. */
export function CodeBlock({ fileName, lines, copy }: CodeBlockProps): ReactElement {
  return (
    <figure className={codeBlockStyles.root}>
      <figcaption className={codeBlockStyles.header}>
        <span className={codeBlockStyles.fileName}>{fileName}</span>
        {copy ? (
          <Button variant="ghost" size="sm" onClick={copy.onClick}>
            {copy.label}
          </Button>
        ) : null}
      </figcaption>
      <pre className={codeBlockStyles.code}>
        {lines.map((line, index) => (
          <Fragment key={index}>
            <span className={codeBlockStyles.number} aria-hidden>
              {index + 1}
            </span>
            <code className={codeBlockStyles.line}>{`${line}\n`}</code>
          </Fragment>
        ))}
      </pre>
    </figure>
  );
}
