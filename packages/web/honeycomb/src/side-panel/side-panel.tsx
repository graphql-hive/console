import { useId, type ReactElement, type ReactNode } from 'react';
import { Button } from '../button/button';
import { sidePanelStyles as styles } from './side-panel.css';

export type SidePanelProps = {
  /** What the panel shows: "Operation details". */
  title: ReactNode;
  labels: {
    /** Names the close button: "Close". */
    close: string;
  };
  /** Called by the close button and by Escape while focus is in the panel. */
  onClose: () => void;
  children?: ReactNode;
};

/**
 * The details of the selected row, beside the list it came from. It is part of the page, not a
 * layer over it: the host shows it while a row is selected and puts focus back on that row when
 * it closes. Given a height by its host, its content scrolls under the title.
 */
export function SidePanel({ title, labels, onClose, children }: SidePanelProps): ReactElement {
  const titleId = useId();
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape closes the panel from any control inside
    <aside
      className={styles.panel}
      aria-labelledby={titleId}
      onKeyDown={event => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <Button
          iconOnly
          variant="ghost"
          size="sm"
          icon="x"
          label={labels.close}
          onClick={onClose}
        />
      </div>
      <div className={styles.body}>{children}</div>
    </aside>
  );
}
