import type { ReactElement } from 'react';
import { rest } from './hive-frames';
import { emptyHiveStyles } from './empty-hive.css';

// Path data from Illustration / Empty hive, still in Figma (Components / Layouts): 6px pixels.
const layers = [
  {
    tone: 'light',
    at: [48, 24],
    d: 'M42 0H66V6H42ZM24 12H84V18H24ZM18 18H90V24H18ZM12 30H96V36H12ZM6 36H102V42H6ZM6 48H102V54H6ZM0 54H108V60H0ZM0 66H48V72H0ZM60 66H108V72H60ZM0 72H42V78H0ZM66 72H108V78H66ZM0 84H42V90H0ZM66 84H108V90H66ZM0 90H42V96H0ZM66 90H108V96H66Z',
  },
  {
    tone: 'mid',
    at: [12, 30],
    d: 'M66 0H114V6H66ZM48 18H132V24H48ZM42 36H138V42H42ZM36 54H144V60H36ZM36 72H78V78H36ZM102 72H144V78H102ZM0 96H192V102H0Z',
  },
  {
    tone: 'dark',
    at: [24, 6],
    d: 'M72 0H84V12H72ZM66 12H90V18H66ZM54 18H66V24H54ZM90 18H102V24H90ZM48 24H54V30H48ZM102 24H108V30H102ZM42 30H48V36H42ZM108 30H114V36H108ZM36 36H42V42H36ZM114 36H120V42H114ZM30 42H36V54H30ZM120 42H126V54H120ZM24 54H30V72H24ZM126 54H132V72H126ZM18 72H24V114H18ZM132 72H138V114H132ZM72 84H84V90H72ZM66 90H90V114H66ZM156 108H162V114H156ZM0 114H6V120H0ZM18 114H138V120H18ZM150 114H162V120H150ZM174 114H180V120H174Z',
  },
] as const;

export type EmptyHiveProps = {
  /** `page` is 216 by 144, `block` half that. */
  size?: 'page' | 'block';
  /** Flies the bee around the hive. Off, there is no bee. */
  animated?: boolean;
};

/** The empty hive, in pixels. Decoration only: the text beside it says what is empty. */
export function EmptyHive({ size = 'page', animated = false }: EmptyHiveProps): ReactElement {
  return (
    <svg
      className={`${emptyHiveStyles.hive} ${emptyHiveStyles.size[size]}`}
      viewBox="0 0 216 144"
      aria-hidden
    >
      {layers.map(layer => (
        <path
          key={layer.tone}
          className={emptyHiveStyles.tone[layer.tone]}
          transform={`translate(${layer.at[0]} ${layer.at[1]})`}
          d={layer.d}
        />
      ))}
      {animated ? (
        <>
          {emptyHiveStyles.drops.map(drop => (
            <rect
              key={drop}
              className={drop}
              x={rest.x + 1.5}
              y={rest.y + 1.5}
              width={3}
              height={3}
            />
          ))}
          <rect className={emptyHiveStyles.bee} width={6} height={6} />
        </>
      ) : null}
    </svg>
  );
}
