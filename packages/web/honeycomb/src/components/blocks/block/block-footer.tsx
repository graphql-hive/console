import type { ReactElement } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Icon, type IconName, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import { blockFooterStyles } from './block-footer.css';

export type BlockFooterProps = LinkProps;

const trailing: Partial<Record<NonNullable<LinkProps['kind']>, IconName>> = {
  internal: 'arrow-right',
  external: 'arrow-up-right',
  add: 'plus',
};

/**
 * The way out of a block: a rule under its content and one quiet link that darkens on hover while
 * its arrow moves along. It keeps to the bottom of a block its grid has made taller.
 */
export function BlockFooter({
  kind = 'internal',
  render,
  children,
  ...rest
}: BlockFooterProps): ReactElement {
  const icon = trailing[kind];
  const link = useRender({
    defaultTagName: 'a',
    render,
    props: {
      ...rest,
      className: blockFooterStyles.link,
      children: (
        <>
          {children}
          {icon ? (
            <span className={blockFooterStyles.icon({ moves: kind !== 'add' })}>
              <Icon name={icon} size={12} />
            </span>
          ) : null}
        </>
      ),
    },
  });
  return <div className={blockFooterStyles.footer}>{link}</div>;
}
