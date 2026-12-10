import type { ReactElement, ReactNode } from 'react';
import { SdlViewer, type SdlViewerProps } from '@graphql-hive/apiary/components';
import { Card, type ButtonAction } from '@graphql-hive/honeycomb-primitives';
import {
  CoordinateUsagePanel,
  type CoordinateUsagePanelProps,
} from '../../data/coordinate-usage-panel/coordinate-usage-panel';
import { MenuEmptyState } from '../../floating/menu/menu-panel';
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
  /** The selected field's usage, beside the SDL. */
  panel: CoordinateUsagePanelProps;
  /** There is no SDL to show: nothing composed, or it couldn't be read. It takes the whole width. */
  empty?: { icon: 'cube' | 'warning'; title: ReactNode; body: ReactNode; action?: ButtonAction };
};

/**
 * The Schema page's SDL view: the whole schema as text in Apiary's viewer, with each field's
 * requests beside it, and the selected field's usage in a tray on the right.
 */
export function SchemaSdl({ panel, empty, ...viewer }: SchemaSdlProps): ReactElement {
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
      <div className={styles.viewer}>
        <SdlViewer {...viewer} frame="bordered" />
      </div>
      <Card variant="tray">
        <CoordinateUsagePanel {...panel} />
      </Card>
    </div>
  );
}
