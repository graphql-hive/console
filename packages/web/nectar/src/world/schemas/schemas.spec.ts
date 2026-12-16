import { buildASTSchema, buildSchema, parse, validate, type GraphQLSchema } from 'graphql';
import { composeServices } from '@theguild/federation-composition';
import { demoWorld } from '../index';
import type { Project } from '../types';
import { stitch } from './stitch';

// The API a project's clients see, put together the way its project type does it.
function apiOf(project: Project): GraphQLSchema {
  const schema = project.schema!;
  if (project.type === 'SINGLE') {
    if (!('sdl' in schema)) {
      throw new Error('A monolith has one SDL.');
    }
    return buildSchema(schema.sdl);
  }
  if (!('services' in schema)) {
    throw new Error(`A ${project.type.toLowerCase()} project has services.`);
  }
  if (project.type === 'STITCHING') {
    return buildASTSchema(stitch(schema.services));
  }
  const composed = composeServices(
    schema.services.map(service => ({ name: service.name, typeDefs: parse(service.sdl) })),
  );
  if (composed.errors) {
    throw new Error(composed.errors.map(error => error.message).join('\n'));
  }
  return buildSchema(composed.publicSdl!);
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
