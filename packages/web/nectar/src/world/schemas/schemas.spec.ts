import { buildSchema, parse, validate, type GraphQLSchema } from 'graphql';
import { demoWorld } from '../index';
import type { Project } from '../types';
import { compose } from './compose';

// The API a project's clients see, put together the way its project type does it.
function apiOf(project: Project): GraphQLSchema {
  const schema = project.schema!;
  if ('sdl' in schema !== (project.type === 'SINGLE')) {
    throw new Error('A monolith has one SDL, and the other project types have services.');
  }
  const composed = compose(project.type, schema);
  if (!composed.sdl) {
    throw new Error(composed.errors.join('\n'));
  }
  return buildSchema(composed.sdl);
}

const projects = demoWorld.organizations.flatMap(organization =>
  organization.projects
    .filter(project => project.schema)
    .map(project => [`${organization.slug}/${project.slug}`, project] as const),
);

test.each(projects)('%s has a schema that builds and operations it accepts', (_, project) => {
  const api = apiOf(project);
  for (const operation of project.operations ?? []) {
    expect(
      validate(api, parse(operation.document)).map(error => `${operation.name}: ${error.message}`),
    ).toEqual([]);
  }
});

test('every project with a published target has a schema', () => {
  const missing = demoWorld.organizations.flatMap(organization =>
    organization.projects
      .filter(project => project.targets.some(target => target.published) && !project.schema)
      .map(project => project.slug),
  );
  expect(missing).toEqual([]);
});
