import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import { SdlViewer, type SdlViewerProps } from '@graphql-hive/apiary/components';
import type { ButtonAction } from '@graphql-hive/honeycomb-primitives';
import { MenuEmptyState } from '@graphql-hive/honeycomb-primitives';
import { CoordinateUsage, type CoordinateUsageProps } from './coordinate-usage';
import { schemaSdlStyles as styles } from './schema-sdl.css';

export type SchemaSdlProps = Pick<
  SdlViewerProps,
  | 'sdl'
  | 'loading'
  | 'annotations'
  | 'annotationLabel'
  | 'tags'
  | 'dimmed'
  | 'selected'
  | 'onSelect'
  | 'reveal'
  | 'typeHref'
  | 'renderHover'
  | 'status'
> & {
  /** The selected field's usage, beside the SDL. Give it `empty` when no field is selected. */
  usage: Omit<CoordinateUsageProps, 'layout' | 'tray'>;
  /** There is no SDL to show: nothing composed, or it couldn't be read. It takes the whole width. */
  empty?: { icon: 'cube' | 'warning'; title: ReactNode; body: ReactNode; action?: ButtonAction };
};

/**
 * The Schema page's SDL view: the whole schema as text in Apiary's viewer, with each field's
 * requests beside it, and the selected field's usage in a tray on the right. The viewer is as tall
 * as the schema and scrolls with the page; the tray stays at the top and scrolls inside itself, from its top again
 * when another field is selected.
 */
export function SchemaSdl({ usage, empty, ...viewer }: SchemaSdlProps): ReactElement {
  const tray = useRef<HTMLDivElement>(null);
  const { selected } = viewer;
  // Another field's usage starts at its top.
  useEffect(() => {
    tray.current?.scrollTo({ top: 0 });
  }, [selected]);
  if (empty) {
    return (
      <div className={styles.empty}>
        <MenuEmptyState icon={empty.icon} title={empty.title} action={empty.action}>
          {empty.body}
        </MenuEmptyState>
      </div>
    );
  }
  return (
    <div className={styles.root}>
      <div className={viewer.loading ? styles.viewer.loading : styles.viewer.full}>
        <SdlViewer {...viewer} frame="bordered" height={viewer.loading ? undefined : 'auto'} />
      </div>
      <div className={styles.tray}>
        <div ref={tray} className={styles.trayScroll}>
          <CoordinateUsage {...usage} layout="column" tray={false} />
        </div>
      </div>
    </div>
  );
}
