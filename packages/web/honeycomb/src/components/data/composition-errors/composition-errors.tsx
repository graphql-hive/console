import type { ReactElement, ReactNode } from 'react';
import { CodeLabel, Row, Stack } from '@graphql-hive/honeycomb-primitives';
import { compositionErrorsStyles as styles } from './composition-errors.css';

export type CompositionErrorLocation = {
  /** What this place is to the error: "Interface field". */
  label: string;
  /** The schema coordinate: "Product.sku". */
  coordinate: string;
  subgraph: string;
};

export type CompositionError = {
  message: ReactNode;
  /** The error's code: "INVALID_GRAPHQL". */
  code?: string;
  /** Where in the subgraphs the error comes from. */
  locations?: readonly CompositionErrorLocation[];
  /** What would fix it, in a sentence. */
  fix?: ReactNode;
};

export type CompositionErrorsProps = {
  /** Names the list for assistive technology: "Composition errors". */
  label: string;
  errors: readonly CompositionError[];
};

function ErrorLocationRow({ location }: { location: CompositionErrorLocation }): ReactElement {
  return (
    <div className={styles.location}>
      <span className={styles.locationLabel}>{location.label}</span>
      <span className={styles.coordinate}>{location.coordinate}</span>
      <CodeLabel icon="package">{location.subgraph}</CodeLabel>
    </div>
  );
}

function CompositionErrorItem({
  error,
  number,
}: {
  error: CompositionError;
  number: number;
}): ReactElement {
  return (
    <Stack gap={3} render={<li />}>
      <Row gap={4} align="start">
        <span className={styles.number} aria-hidden="true">
          {String(number).padStart(2, '0')}
        </span>
        <span className={styles.message}>{error.message}</span>
        {error.code ? <CodeLabel>{error.code}</CodeLabel> : null}
      </Row>
      {error.locations?.length || error.fix ? (
        <div className={styles.detail}>
          {error.locations?.map(location => (
            <ErrorLocationRow
              key={`${location.coordinate} ${location.subgraph}`}
              location={location}
            />
          ))}
          {error.fix ? <p className={styles.fix}>{error.fix}</p> : null}
        </div>
      ) : null}
    </Stack>
  );
}

/**
 * Figma's CompositionErrorRow with its CompositionErrorDetail: why a supergraph doesn't compose,
 * one numbered error at a time, each with the places in the subgraphs it comes from and a fix.
 */
export function CompositionErrors({ label, errors }: CompositionErrorsProps): ReactElement {
  return (
    <Stack gap={3} render={<ol aria-label={label} />}>
      {errors.map((error, index) => (
        <CompositionErrorItem key={index} error={error} number={index + 1} />
      ))}
    </Stack>
  );
}
