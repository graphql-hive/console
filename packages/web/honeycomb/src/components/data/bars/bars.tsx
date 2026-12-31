import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Row } from '@graphql-hive/honeycomb-primitives';
import { barStyles } from './bar.css';
import { barsStyles } from './bars.css';

export type BarEntry = {
  label: ReactNode;
  /** Beside the label in the code font, such as a version. */
  detail?: ReactNode;
  /** The share as text, already formatted: "41%". */
  value: ReactNode;
  /** A line under the label, `stacked` only: what else is counted in this bar. */
  sub?: ReactNode;
  /** The filled part of the bar, from 0 to 1. */
  share: number;
  /** Quiets a row that is not one thing, such as "16 others" or "unknown". */
  muted?: boolean;
  /** Makes the label a link to what the bar counts, such as a client's page. */
  href?: string;
  /** The router's link for the label, such as TanStack's `<Link to="…" />`. */
  render?: useRender.RenderProp;
};

export type BarsProps = {
  /** `stacked` puts each label over a full-width bar; `inline` is one line with a short bar. */
  layout?: 'stacked' | 'inline';
  items: readonly BarEntry[];
};

type BarProps = { share: number; short?: boolean; muted?: boolean };

function Bar({ share, short = false, muted = false }: BarProps): ReactElement {
  const width = `${Math.min(1, Math.max(0, share)) * 100}%`;
  return (
    <span
      className={`${barStyles.track} ${short ? barsStyles.shortBar : barsStyles.fullBar}`}
      aria-hidden
    >
      <span
        className={muted ? `${barStyles.fill} ${barsStyles.mutedFill}` : barStyles.fill}
        style={{ width }}
      />
    </span>
  );
}

type BarLabelProps = Pick<BarEntry, 'label' | 'href' | 'render'>;

function BarLabel({ label, href, render }: BarLabelProps): ReactElement {
  const linked = href !== undefined || render !== undefined;
  return useRender({
    // oxlint-disable-next-line jsx-a11y/anchor-has-content -- the label is passed below
    render: linked ? (render ?? <a href={href} />) : <span />,
    props: { className: linked ? barsStyles.link : undefined, children: label },
  });
}

type BarsItemProps = BarEntry & { layout: NonNullable<BarsProps['layout']> };

function BarsItem({
  layout,
  label,
  detail,
  value,
  sub,
  share,
  muted,
  href,
  render,
}: BarsItemProps): ReactElement {
  const name = <BarLabel label={label} href={href} render={render} />;
  if (layout === 'inline') {
    return (
      <li className={barsStyles.inline}>
        <span
          className={
            muted ? `${barsStyles.inlineLabel} ${barsStyles.mutedLabel}` : barsStyles.inlineLabel
          }
        >
          {name}
        </span>
        {detail === undefined ? null : <span className={barsStyles.detail}>{detail}</span>}
        <span className={barsStyles.leader} />
        <Bar share={share} muted={muted} short />
        <span className={barsStyles.inlineValue}>{value}</span>
      </li>
    );
  }

  return (
    <li className={barsStyles.stacked}>
      <Row gap={2} render={<span />}>
        <span
          className={
            muted ? `${barsStyles.stackedLabel} ${barsStyles.mutedLabel}` : barsStyles.stackedLabel
          }
        >
          {name}
        </span>
        {detail === undefined ? null : <span className={barsStyles.detail}>{detail}</span>}
        <span className={barsStyles.spacer} />
        <span className={barsStyles.value}>{value}</span>
      </Row>
      {sub === undefined ? null : <span className={barsStyles.sub}>{sub}</span>}
      <Bar share={share} muted={muted} />
    </li>
  );
}

/** Shares of a total, one bar each. */
export function Bars({ layout = 'stacked', items }: BarsProps): ReactElement {
  return (
    <ul className={barsStyles.list}>
      {items.map((item, index) => (
        <BarsItem key={index} layout={layout} {...item} />
      ))}
    </ul>
  );
}
