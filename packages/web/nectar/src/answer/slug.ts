/** Slugs no project or target may take, as they are pages of the app. */
export const reservedSlugs = ['view', 'new'];

/** What the API says of a slug it will not take (`project/validation.ts`, `target/validation.ts`). */
export const slugProblem = (kind: 'Project' | 'Target', slug: string): string | null =>
  slug.length === 0
    ? `${kind} slug is required`
    : slug.length > 50
      ? 'Slug must be at most 50 characters long'
      : !/^[a-z0-9-]+$/.test(slug)
        ? 'Slug can only contain lowercase letters, numbers and dashes'
        : slug === 'view'
          ? "Slug can't be 'view'"
          : null;
