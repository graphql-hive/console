import type { FilterChipProps } from '../filter-row/filter-row';

/** The filters a preview starts with, as the Insights page draws them. */
export const insightsFilters: Omit<FilterChipProps, 'onRemove' | 'panel'>[] = [
  { id: 'client', name: 'Client', icon: 'devices', value: 'admin-app' },
  { id: 'operation', name: 'Operation', icon: 'code', value: '3 operations' },
  { id: 'field', name: 'Field', icon: 'textbox', value: 'User.fullName' },
];

/** Filters that keep their name, one of them excluding. */
export const namedFilters: Omit<FilterChipProps, 'onRemove' | 'panel'>[] = [
  { id: 'status', name: 'Status', operator: 'is not', value: 'Passed' },
  { id: 'author', name: 'Author', value: 'sam.rivera' },
];

export const longFilter: Omit<FilterChipProps, 'onRemove' | 'panel'> = {
  id: 'long',
  name: 'Operation',
  icon: 'code',
  value: 'ProductRecommendationsForTheHomePageHeroCarouselWithFallbacks',
};
