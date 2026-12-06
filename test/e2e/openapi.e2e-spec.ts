import type { OpenAPIObject } from '@nestjs/swagger';
import { buildOpenApiDocument } from '../../src/bootstrap/openapi.js';
import { startApp, type E2eApp } from './support/app.js';

type Operation = {
  security?: unknown[];
  tags?: string[];
  responses: Record<string, { description?: string; content?: unknown; headers?: Record<string, unknown> }>;
};
type Schema = { properties?: Record<string, { type?: string; items?: { type?: string; $ref?: string }; description?: string }> };

let e2e: E2eApp;
let document: OpenAPIObject;

beforeAll(async () => {
  e2e = await startApp();
  document = buildOpenApiDocument(e2e.app, { uri: 'http://localhost/sso', realm: 'rmu' });
});

afterAll(async () => {
  await e2e?.stop();
});

const operation = (path: string, method: string) => (document.paths[path] as Record<string, Operation>)[method];
const schema = (name: string) => document.components!.schemas![name] as Schema;

describe('OpenAPI', () => {
  it('documents every operation with security and leaves the operational endpoints out', () => {
    expect(document.paths['/v1/health']).toBeUndefined();
    expect(document.paths['/v1/info']).toBeUndefined();
    expect(operation('/v1/npcs', 'get').security).toEqual([{ oauth2: [], 'access-token': [] }]);
  });

  it('is an OpenAPI 3.1 contract without an email, whose operations carry one declared tag', () => {
    expect(document.openapi).toBe('3.1.0');
    expect(document.info.contact).not.toHaveProperty('email');
    const declared = (document.tags ?? []).map(tag => tag.name);
    for (const methods of Object.values(document.paths)) {
      for (const op of Object.values(methods as Record<string, Operation>)) {
        expect(op.tags).toHaveLength(1);
        expect(declared).toContain(op.tags![0]);
      }
    }
  });

  it('documents the content of a page as an array of NPCs', () => {
    expect(schema('NpcPageDto').properties!.content).toMatchObject({ type: 'array', items: { $ref: '#/components/schemas/NpcDto' } });
  });

  it('documents 201 for the creation', () => {
    expect(Object.keys(operation('/v1/npcs', 'post').responses)).toContain('201');
    expect(Object.keys(operation('/v1/npcs', 'post').responses)).not.toContain('200');
    expect(operation('/v1/npcs', 'post').responses['201'].headers).toHaveProperty('Location');
  });

  it('documents the attacks as structured objects', () => {
    expect(schema('CreateNpcDto').properties!.attacks).toMatchObject({
      type: 'array',
      items: { $ref: '#/components/schemas/NpcAttackDto' },
    });
    expect(schema('UpdateNpcDto').properties!.realmId).toBeUndefined();
  });

  it('documents the encounter endpoints, with 200 for the stateless resolution (spec 061)', () => {
    expect(operation('/v1/encounter-tables', 'get').security).toEqual([{ oauth2: [], 'access-token': [] }]);
    expect(Object.keys(operation('/v1/encounter-tables/{id}', 'get').responses)).toContain('404');
    expect(Object.keys(operation('/v1/encounter-settings', 'get').responses)).toContain('404');
    expect(Object.keys(operation('/v1/encounters/resolve', 'post').responses)).toEqual(expect.arrayContaining(['200', '400', '404']));
    expect(Object.keys(operation('/v1/encounters/resolve', 'post').responses)).not.toContain('201');
    expect(schema('ResolveEncounterDto').properties!.rolls).toMatchObject({ type: 'array' });
  });

  it('uses examples of NPCs in the error format', () => {
    expect(JSON.stringify(schema('ErrorDto'))).toMatch(/\/v1\/npcs\//);
  });
});
