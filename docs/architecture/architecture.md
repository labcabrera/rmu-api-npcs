# Architecture

This document describes how rmu-api-npcs is built: its architectural style, components, technology and dependencies. It is intended for developers and architects working on or reviewing the service.

## Overview

rmu-api-npcs keeps the non-player characters and creatures of RMU Engine. An NPC is a stat block: category, level, size, hits, armor type and defensive bonus, modes of movement, attacks, skills, resistances, talents and items. Each NPC belongs to a realm of rmu-api-core, which decides who reads and changes it, or to none, and then it is global. The service also holds the encounter tables and resolves the rolls of a random encounter, without storing anything about it.

## Architectural style

The service follows hexagonal architecture with CQRS, on the template of rmu-api-core. Each feature is a module under `src/modules/<feature>/` with four layers:

- `domain`: aggregates, value objects, domain services and events. It imports nothing from the other layers.
- `application`: commands, queries and their handlers under `cqrs/`, and the ports the handlers depend on under `ports/`.
- `infrastructure`: adapters of the ports, such as Mongo repositories and the client of rmu-api-core.
- `interfaces`: REST controllers with their DTOs under `http/`, and Kafka consumers under `messaging/`.

Dependencies point inwards. Ports are interfaces with a `Symbol` token exported next to them, and each module binds the token to its adapter.

`src/modules/shared/` holds what every module uses: the base aggregate and repository, the domain event publisher, RSQL search, the JWT strategy and guard, the service token, the HTTP client and the error filter.

## Context

![C4 context](../diagrams/c4-context.svg)

Source: [c4-context.puml](../diagrams/c4-context.puml). Players and game masters use the RMU Engine frontends, which call this API through the gateway. rmu-api-strategic and rmu-api-tactical read NPCs from it. The service asks rmu-api-core for the realms a user reads and writes, stores its data in MongoDB, validates tokens issued by Keycloak and exchanges events through Kafka.

## Components

![C4 components](../diagrams/c4-component.svg)

Source: [c4-component.puml](../diagrams/c4-component.puml).

| Component | Responsibility |
| --- | --- |
| REST controllers | Expose the operations of the [OpenAPI contract](../apis/provided/rmu-api-npcs-v1.yaml), validate requests and map results to response DTOs. |
| Authentication | Validates access tokens. |
| Command and query handlers | Run the use cases of each module. |
| NPC access | Decides what a user may do with an NPC from the level the user has on its realm, kept in memory for 30 seconds per user. |
| Domain model | The NPC aggregate with its stat block, and the resolution of an encounter. |
| Repository adapters | Load and save NPCs in MongoDB with a version check, and read the encounter tables and settings. |
| Domain event publisher | Publishes the events of the NPCs to Kafka. |
| Event consumer | Deletes the NPCs of a realm that rmu-api-core has deleted. |
| Core client | Reads a realm and the realms a user has access to, with the service token. |

The modules are `npcs` and `encounters`.

## Encounters

`POST /v1/encounters/resolve` is stateless. The client sends every roll made so far: optionally the encounter check (population, avoidance and activity rolls with their modifiers) and the rolls on the tables. The service loads the tables and the settings, walks the tables as the rolls say, following the rows that send to another table, and answers the result or the roll that is still missing. The client then asks again with that roll added. Nothing is stored.

The encounter tables and settings are read-only for the service: they are imported into the database from outside it.

## Technology stack

| Technology | Version | Purpose |
| --- | --- | --- |
| Node.js | 24 | Runtime. |
| TypeScript | 6 | Language, as ES modules. |
| NestJS | 12 | Application framework, with its CQRS, microservices, Swagger, Terminus and throttler modules. |
| Mongoose | 9 | MongoDB object modelling. |
| kafkajs | 2 | Kafka producer and consumer. |
| Passport JWT and jwks-rsa | 4 | Access token validation. |
| Joi | 18 | Validation of the environment at start-up. |
| SWC | 1 | Build, without type checking. |
| Vitest | 5 | Unit and end-to-end tests. |
| pnpm | 10 | Package manager. |

## External dependencies

| Dependency | Type | Purpose | Reference |
| --- | --- | --- | --- |
| MongoDB | Database | Stores the NPCs, the encounter tables and their settings. | [Persistence](persistence.md) |
| Kafka | Broker | Publishes the events of the NPCs and receives the deleted realms of rmu-api-core. | [Messaging](messaging.md) |
| Keycloak | Identity provider | Issues the access tokens the service validates and its own service token. | [Security](security.md) |
| rmu-api-core | REST API | Realms, and the level of a user on each of them. | [Integrations](integrations.md) |

## Related decisions

The project has no architectural decision records of its own under `docs/adr/` yet.
