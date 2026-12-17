import type { InsightsFilterConfigurationInput, Resolvers } from '../__generated__/types';
import { allowed, can } from '../answer/can';
import { connection } from '../answer/connection';
import { targetBy } from '../answer/find';
import { hashesOf, notifyingOf, rulesUsing, type FilterNode } from '../world/alerts';
import { idOf } from '../world/ids';
import { ago } from '../world/time';
import { operationHash } from '../world/traffic';
import type { SavedFilter } from '../world/types';
import type { ProjectNode, TargetNode, World } from '../world/world';

const refused = (message: string) => ({ ok: null, error: { message } });

// A private filter is only its maker's.
const visible = (world: World, filter: FilterNode) =>
  filter.data.visibility === 'SHARED' || filter.data.by === world.viewer.key;

const changeable = (world: World, filter: FilterNode) =>
  filter.data.visibility === 'SHARED'
    ? can(world, filter.project.organization, 'sharedSavedFilter:modify')
    : filter.data.by === world.viewer.key;

const found = (world: World, target: TargetNode | undefined, id: string) =>
  target && notifyingOf(target.project).filters.find(one => one.id === id && visible(world, one));

const usedBy = (world: World, filter: FilterNode) =>
  rulesUsing(filter, world.targetsOf(filter.project)).length;

// The API's own limits and wording, in its order.
function problemWith(name: string | null | undefined, description: string | null | undefined) {
  if (name != null && name.trim().length === 0) {
    return 'Name is required';
  }
  if (name != null && name.trim().length > 100) {
    return 'Name must be at most 100 characters long';
  }
  return description != null && description.length > 500
    ? 'Description must be at most 500 characters long'
    : undefined;
}

/** What Insights sends, as the world writes a filter: operations by name. */
function written(
  project: ProjectNode,
  input: InsightsFilterConfigurationInput | null | undefined,
): Partial<SavedFilter> {
  const hashes = input?.operationHashes ?? [];
  return {
    operations: (project.data.operations ?? [])
      .filter(operation => hashes.includes(operationHash(operation)))
      .map(operation => operation.name),
    excludeOperations: input?.excludeOperations === true,
    clients: (input?.clientFilters ?? []).map(client => ({
      name: client.name,
      versions: client.versions ?? undefined,
    })),
    excludeClients: input?.excludeClientFilters === true,
    coordinates: input?.schemaCoordinates ?? [],
    range: input?.dateRange ?? undefined,
  };
}

export const savedFilterResolvers: Resolvers = {
  Target: {
    viewerCanCreateSavedFilter: () => true,
    viewerCanShareSavedFilter: (target, _args, { world }) =>
      can(world, target.project.organization, 'sharedSavedFilter:modify'),
    savedFilter: (target, { id }, { world }) => found(world, target, id) ?? null,
    savedFilters: (target, { first, after, search, visibility }, { world }) => {
      const wanted = search?.trim().toLowerCase();
      return connection(
        notifyingOf(target.project).filters.filter(
          filter =>
            visible(world, filter) &&
            (!visibility || filter.data.visibility === visibility) &&
            (!wanted || filter.data.name.toLowerCase().includes(wanted)),
        ),
        { first: first && first > 0 ? Math.min(first, 50) : 50, after },
      );
    },
  },
  SavedFilter: {
    name: filter => filter.data.name,
    description: filter => filter.data.description ?? null,
    visibility: filter => filter.data.visibility,
    viewsCount: filter => filter.views,
    createdAt: (filter, _args, { now }) => ago(now, filter.data.created),
    updatedAt: (filter, _args, { now }) => ago(now, filter.data.updated ?? filter.data.created),
    createdBy: (filter, _args, { world }) => world.person(filter.data.by) ?? null,
    updatedBy: (filter, _args, { world }) =>
      world.person(filter.data.updatedBy ?? filter.data.by) ?? null,
    filters: filter => ({
      operationHashes: hashesOf(filter),
      excludeOperations: filter.data.excludeOperations === true,
      clientFilters: (filter.data.clients ?? []).map(client => ({
        name: client.name,
        versions: client.versions ? [...client.versions] : null,
      })),
      excludeClientFilters: filter.data.excludeClients === true,
      schemaCoordinates: [...(filter.data.coordinates ?? [])],
      dateRange: filter.data.range ?? null,
    }),
    usedByAlertRulesCount: (filter, _args, { world }) => usedBy(world, filter),
    viewerCanUpdate: (filter, _args, { world }) => changeable(world, filter),
    viewerCanDelete: (filter, _args, { world }) => changeable(world, filter),
  },
  Mutation: {
    createSavedFilter: (_, { input }, { world }) => {
      const target = targetBy(world, input.target);
      if (!target) {
        return refused('Target not found');
      }
      const problem = problemWith(input.name, input.description);
      if (problem) {
        return refused(problem);
      }
      if (input.visibility === 'SHARED') {
        allowed(world, target.project.organization, 'sharedSavedFilter:modify');
      }
      const { filters } = notifyingOf(target.project);
      const savedFilter: FilterNode = {
        id: idOf('filter', target.project.id, 'made', String(filters.length + 1)),
        project: target.project,
        data: {
          ...written(target.project, input.insightsFilter),
          name: input.name.trim(),
          description: input.description ?? undefined,
          visibility: input.visibility,
          by: world.viewer.key,
          created: {},
        },
        views: 0,
      };
      filters.unshift(savedFilter);
      return { ok: { savedFilter }, error: null };
    },
    updateSavedFilter: (_, { input }, { world }) => {
      const target = targetBy(world, input.target);
      if (!target) {
        return refused('Target not found');
      }
      const savedFilter = found(world, target, input.id);
      if (!savedFilter) {
        return refused('Saved filter not found');
      }
      if (savedFilter.data.visibility === 'PRIVATE' && savedFilter.data.by !== world.viewer.key) {
        return refused('You do not have permission to update this filter');
      }
      const problem = problemWith(input.name, input.description);
      if (problem) {
        return refused(problem);
      }
      const visibility = input.visibility ?? savedFilter.data.visibility;
      if (visibility === 'SHARED' || savedFilter.data.visibility === 'SHARED') {
        allowed(world, target.project.organization, 'sharedSavedFilter:modify');
      }
      savedFilter.data = {
        ...savedFilter.data,
        ...(input.insightsFilter ? written(target.project, input.insightsFilter) : {}),
        name: input.name?.trim() ?? savedFilter.data.name,
        description:
          input.description === undefined
            ? savedFilter.data.description
            : (input.description ?? undefined),
        visibility,
        updated: {},
        updatedBy: world.viewer.key,
      };
      return { ok: { savedFilter }, error: null };
    },
    deleteSavedFilter: (_, { input }, { world }) => {
      const target = targetBy(world, input.target);
      if (!target) {
        return refused('Target not found');
      }
      const savedFilter = found(world, target, input.id);
      if (!savedFilter) {
        return refused('Saved filter not found');
      }
      if (savedFilter.data.visibility === 'SHARED') {
        allowed(world, target.project.organization, 'sharedSavedFilter:modify');
      } else if (savedFilter.data.by !== world.viewer.key) {
        return refused('You do not have permission to delete this filter');
      }
      const rules = usedBy(world, savedFilter);
      if (rules > 0) {
        return refused(
          `This filter is used by ${rules} alert rule${rules === 1 ? '' : 's'}. Detach it from those alerts first.`,
        );
      }
      const { filters } = notifyingOf(target.project);
      filters.splice(filters.indexOf(savedFilter), 1);
      return { ok: { deletedId: savedFilter.id }, error: null };
    },
    trackSavedFilterView: (_, { input }, { world }) => {
      const target = targetBy(world, input.target);
      if (!target) {
        return refused('Target not found');
      }
      const savedFilter = found(world, target, input.id);
      if (!savedFilter) {
        return refused('Saved filter not found');
      }
      savedFilter.views += 1;
      return { ok: { savedFilter }, error: null };
    },
  },
};
