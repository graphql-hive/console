import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  coordinateUsageLabels,
  fieldUsage,
  typePages,
  typePageText,
  typeUsage,
} from '../../../fixtures/schema-types';
import { CoordinateUsage } from './coordinate-usage';
import { typePagePreviewStyles as styles } from './type-page.preview.css';

export const nav: NavPath = 'Blocks/CoordinateUsage';

const states = ['used', 'no-endpoint', 'unused', 'no-metrics', 'type'] as const;
const user = typePages.User!;
const nothing = () => undefined;

/**
 * Figma's CoordinateUsage in its five states, for User.fullName: `no-endpoint` can't run anything,
 * `unused` is User.legacyId, `no-metrics` is a gateway that reports no resolutions, and `type` is
 * the whole type's usage, which has no tray.
 */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'used' },
  }),
  render: ({ state }) => {
    const blocked =
      state === 'no-endpoint'
        ? {
            text: typePageText.noEndpoint.text,
            link: { children: typePageText.noEndpoint.link, onClick: nothing },
          }
        : undefined;
    if (state === 'type') {
      const whole = typeUsage(user);
      return (
        <div className={styles.content}>
          <CoordinateUsage
            tray={false}
            labels={coordinateUsageLabels(user.name)}
            requestsChart={whole.requestsChart}
            operations={{
              rows: whole.operations.slice(0, 5),
              onRun: nothing,
              more: {
                text: typePageText.showing(5, whole.operations.length),
                action: { label: typePageText.showMore(25), onClick: nothing },
              },
            }}
            clients={{
              items: whole.clients.slice(0, 4),
              more: {
                text: typePageText.showing(4, whole.clients.length),
                action: { label: typePageText.showMore(8), onClick: nothing },
              },
            }}
          />
        </div>
      );
    }
    const report = fieldUsage(
      user,
      state === 'unused' ? 'legacyId' : 'fullName',
      state !== 'no-metrics',
    )!;
    return (
      <div className={styles.content}>
        <CoordinateUsage
          labels={coordinateUsageLabels(report.coordinate)}
          summary={report.summary}
          action={
            report.stats
              ? { label: typePageText.tryField, disabled: blocked !== undefined, onClick: nothing }
              : undefined
          }
          stats={report.stats}
          requestsChart={report.requestsChart}
          resolutionsChart={report.resolutionsChart}
          errorCodesChart={report.errorCodesChart}
          operations={
            report.operations ? { rows: report.operations, onRun: nothing, blocked } : undefined
          }
          clients={report.clients ? { items: report.clients } : undefined}
          federation={report.federation}
          metadata={report.metadata}
          errorCodes={report.errorCodes}
        />
      </div>
    );
  },
});
