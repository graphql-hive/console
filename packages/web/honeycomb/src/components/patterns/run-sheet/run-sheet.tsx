import type { ReactElement } from 'react';
import { Runner } from '@graphql-hive/apiary/components';
import { ApiaryProvider } from '@graphql-hive/apiary/state';
import { Button, type ButtonProps } from '@graphql-hive/honeycomb-primitives';
import { Sheet, type SheetProps } from '../../floating/sheet/sheet';
import type { RunApiary } from './run-apiary';
import { runSheetStyles } from './run-sheet.css';

export type RunSheetProps = Pick<SheetProps, 'open' | 'onOpenChange' | 'title' | 'description'> & {
  /**
   * The runner's store: `defaults.query` and `defaults.variables` are the operation it opens with,
   * `connection.endpoint` is where Run sends it.
   */
  apiary: RunApiary;
  openInLab: Pick<ButtonProps, 'href' | 'render' | 'onClick'>;
  labels: SheetProps['labels'] & { openInLab: string };
};

/**
 * Figma's RunSheet: Apiary's Runner in a Sheet, for running an operation from a type page or an
 * operation page. Each opening starts from the defaults; nothing is kept.
 */
export function RunSheet({
  open,
  onOpenChange,
  title,
  description,
  apiary,
  openInLab,
  labels,
}: RunSheetProps): ReactElement {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      labels={labels}
    >
      <div className={runSheetStyles.root}>
        <ApiaryProvider {...apiary}>
          <Runner
            end={
              <Button variant="ghost" size="sm" {...openInLab}>
                {labels.openInLab}
              </Button>
            }
          />
        </ApiaryProvider>
      </div>
    </Sheet>
  );
}
