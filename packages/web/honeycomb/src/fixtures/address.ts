import type { Location } from './use-place';

/** A page of the product, and one thing on it: a check, a channel, a trace. */
export type Address = {
  organization: string;
  project?: string;
  target?: string;
  /** The Sidebar section and page. Left out for the place's first page. */
  location?: Location;
  /** The id of the one thing the page is about. */
  entity?: string;
};

/**
 * An address as a link's `href`: `#/acme/inventory/production?section=Checks&page=Checks&id=…`.
 * The path is the organization, the project and the target; where in them is in the query. A
 * standalone preview leaves it alone, and the routed preview goes there.
 */
export function addressOf({ organization, project, target, location, entity }: Address): string {
  const place = [organization, project, target].filter((part): part is string => !!part);
  const query = new URLSearchParams({
    ...(location ? { section: location.section } : {}),
    ...(location?.page ? { page: location.page } : {}),
    ...(entity ? { id: entity } : {}),
  }).toString();
  return `#/${place.map(encodeURIComponent).join('/')}${query ? `?${query}` : ''}`;
}

/** Reads an `href` written by `addressOf`. Undefined for any other link. */
export function addressAt(href: string): Address | undefined {
  if (!href.startsWith('#/')) {
    return undefined;
  }
  const [path = '', query = ''] = href.slice(2).split('?');
  const [organization, project, target, ...rest] = path.split('/').map(decodeURIComponent);
  if (!organization || rest.length > 0) {
    return undefined;
  }
  const asked = new URLSearchParams(query);
  const section = asked.get('section');
  return {
    organization,
    project: project || undefined,
    target: target || undefined,
    location: section ? { section, page: asked.get('page') ?? undefined } : undefined,
    entity: asked.get('id') ?? undefined,
  };
}
