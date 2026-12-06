import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import type { Request, Response } from 'express';

/** What the API is for and how it behaves, as the first thing a reader of the contract sees (Markdown). */
const DESCRIPTION = `
The NPCs API keeps the non-player characters and creatures of RMU Engine, each as the stat block a combat needs, and
the tables random encounters are rolled on. RMU Engine is an online assistant for the Rolemaster Unified role-playing
game: a fan project, not affiliated with Iron Crown Enterprises.

## What it offers

- **NPCs**: creatures and non-player characters with their stat block: category, level, size, hits, armor type and
  defensive bonus, modes of movement, attacks, skills, resistances, talents and items. They are searched, created,
  changed and deleted here.
- **Encounters**: the encounter tables and their settings, and a stateless operation that resolves the rolls of an
  encounter made so far and tells which roll is still missing.

The realms an NPC belongs to are kept by the Core API, which this one asks who reads and writes them. The data of the
generic creatures and of the encounter tables is imported into the database and is not part of this API.

## Access

Every operation needs an access token of the RMU realm of Keycloak. An NPC follows its realm: who reads the realm
reads its NPCs, and who writes in it creates, changes and deletes them. Public NPCs are the shared catalog of
creatures, read with their realm, and NPCs without a realm are global, read by every user: only administrators
(\`rmu-admin\`) create, change or delete either. Administrators reach everything. Every NPC in a response carries
\`access\`, what the caller may do with it. Any signed-in user reads the encounter tables and resolves encounters.

## Conventions

- **Search**: the collection of NPCs takes \`q\`, an RSQL expression (\`==\`, \`!=\`, \`<\`, \`<=\`, \`>\`, \`>=\`, \`=in=\`,
  \`=out=\`, \`=re=\` for a case-insensitive contains; \`;\` is and, \`,\` is or).
- **Paging**: \`page\` and \`size\`, up to 1000 items, as the catalog of creatures is loaded whole.
- **Errors**: \`{ statusCode, error, code, message, timestamp, path }\`. \`code\` is stable and meant for clients.
- **Concurrent changes**: an NPC carries a \`version\`. A \`PATCH\` may send the one it read, and gets 409
  \`version-conflict\` when the NPC has changed since.
- **Request limit**: requests are limited per client address, and answer 429 beyond the limit.
`.trim();

/** The tags of the operations, each with the resource it groups. */
const TAGS: Record<string, string> = {
  NPCs: 'Creatures and non-player characters, with the stat block a combat needs.',
  Encounters: 'Encounter tables, their settings and the resolution of the rolls of an encounter.',
};

/** Identifier of the contract: the name of its file under docs/apis/provided. */
export const OPENAPI_ID = 'rmu-api-npcs-v1';

/**
 * The OpenAPI document of the API, from its controllers and DTOs. The Swagger UI serves it and `pnpm openapi:export`
 * writes it to docs/apis/provided, so both come from here. It takes the Keycloak address as an argument because the
 * export reads the modules without starting them, and has no ConfigService.
 */
export function buildOpenApiDocument(app: INestApplication, iam: { uri: string; realm: string }): OpenAPIObject {
  const oidcUri = `${iam.uri}/realms/${iam.realm}/protocol/openid-connect`;
  const openApiConfig = new DocumentBuilder()
    .setTitle('RMU NPCs API')
    .setDescription(DESCRIPTION)
    .setOpenAPIVersion('3.1.0')
    // Version of the contract, not of the service: it changes when the published contract does.
    .setVersion('1.0.0')
    .setLicense('GPL-3.0', 'https://www.gnu.org/licenses/gpl-3.0.html')
    .addExtension('x-api-id', OPENAPI_ID, 'info')
    .addExtension('x-audience', 'internal', 'info')
    .addExtension('x-owner-team', 'rmu-engine', 'info')
    .addExtension('x-lifecycle', 'beta', 'info')
    .setExternalDoc('Project documentation', 'https://github.com/labcabrera/rmu-api-npcs/tree/master/docs')
    .addOAuth2(
      {
        type: 'oauth2',
        flows: {
          authorizationCode: {
            authorizationUrl: `${oidcUri}/auth`,
            tokenUrl: `${oidcUri}/token`,
            scopes: {
              read: 'Read',
              write: 'Write',
            },
          },
        },
      },
      'oauth2',
    )
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'access-token',
    )
    .build();
  // Every tag the controllers use, with what its resource is.
  openApiConfig.tags = Object.entries(TAGS).map(([name, description]) => ({ name, description }));
  // The tags are the ones each operation declares, not the name of its controller.
  const document = SwaggerModule.createDocument(app, openApiConfig, { autoTagControllers: false });
  // DocumentBuilder.setContact() always writes an email: the contact has none.
  document.info.contact = { name: 'RMU Engine (Luis Cabrera)', url: 'https://github.com/labcabrera/rmu-api-npcs/issues' };
  // Every operation needs a token. The health check, which is public, is not part of the contract.
  for (const methods of Object.values(document.paths)) {
    for (const operation of Object.values(methods as Record<string, unknown>)) {
      if (operation && typeof operation === 'object' && 'responses' in operation) {
        (operation as { security?: Record<string, string[]>[] }).security = [{ oauth2: [], 'access-token': [] }];
      }
    }
  }
  moveParameterExamples(document);
  return document;
}

/**
 * The examples of a query DTO belong to the schema of its parameter, as a list (OpenAPI 3.1, where `example` is
 * deprecated in a schema). @nestjs/swagger writes that list on the parameter itself, where only a map is valid, and
 * the `example` of @ApiQuery inside the schema.
 */
function moveParameterExamples(document: OpenAPIObject) {
  type Parameter = { examples?: unknown; schema?: { example?: unknown; examples?: unknown[] } };
  for (const methods of Object.values(document.paths)) {
    for (const operation of Object.values(methods as Record<string, { parameters?: Parameter[] }>)) {
      for (const parameter of operation?.parameters ?? []) {
        if (!parameter.schema) continue;
        if (Array.isArray(parameter.examples)) {
          parameter.schema.examples = parameter.examples;
          delete parameter.examples;
        }
        if (parameter.schema.example !== undefined) {
          parameter.schema.examples = [parameter.schema.example];
          delete parameter.schema.example;
        }
      }
    }
  }
}

export function configureOpenApi(app: INestApplication) {
  const config = app.get(ConfigService);
  const document = buildOpenApiDocument(app, {
    uri: config.get<string>('RMU_IAM_URI')!,
    realm: config.get<string>('RMU_IAM_REALM')!,
  });
  SwaggerModule.setup('api-docs', app, document, {
    swaggerOptions: {
      urls: [
        {
          url: '/api-spec',
          name: 'OpenAPI Specification',
        },
      ],
    },
  });
  app.use('/api-spec', (_req: Request, res: Response) => {
    res.json(document);
  });
}
