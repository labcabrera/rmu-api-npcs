# RMU Engine NPCs API

[![License](https://img.shields.io/badge/license-GPL3.0-green.svg)](https://www.gnu.org/licenses/gpl-3.0.html)
[![Rolemaster](https://img.shields.io/badge/rolemaster-rmu-green.svg)](http://ironcrown.co.uk/unified-rolemaster/)
[![NestJS](https://img.shields.io/badge/NestJS-12-green?logo=nestjs)](https://nestjs.com)

This project is part of RMU Engine: https://github.com/labcabrera/rmu-platform

> [!WARNING]
> **This application is an independent project developed by fans of Rolemaster Unified. It is not affiliated with, endorsed by, or licensed by Iron Crown Enterprises (ICE), the owners of the Rolemaster intellectual property.**
> **All Rolemaster trademarks, game systems, and materials are the property of Iron Crown Enterprises. This software is provided for personal, non-commercial use only. If you enjoy Rolemaster, please support the official publications and content from ICE.**

## Overview

REST API that keeps the NPCs and creatures of RMU Engine. An NPC is the stat block a combat needs: category, level,
size, hits, armor type and defensive bonus, modes of movement, attacks, skills, resistances, talents and items. Each
NPC belongs to a realm of [rmu-api-core](https://github.com/labcabrera/rmu-api-core), which decides who reads and
changes it. The API also holds the encounter tables and resolves the rolls of a random encounter.

The data of the creatures and of the encounter tables is never part of this repository: it is imported into the
database from outside it.

![System context](docs/diagrams/c4-context.svg)

## Getting started

### Requirements

- Node.js 24 (`.nvmrc`; `nvm use`).
- pnpm 10, pinned by the `packageManager` field of `package.json`. `corepack enable` installs that exact version.
- Docker (20.10+) for the infrastructure and the image.

### Infrastructure

The API connects to MongoDB, Kafka and the Keycloak JWKS at startup. Start them from
[rmu-platform](https://github.com/labcabrera/rmu-platform) with `make up-infra`.

### Running locally

```bash
cp .env.example .env   # host ports of the rmu-platform infrastructure
pnpm install
pnpm start:dev         # watch mode on http://localhost:3008, Swagger UI on /api-docs
```

Production build (SWC; `dist/` holds only `.js` and source maps):

```bash
pnpm build
pnpm start:prod
```

## Local development

The API follows the platform and conventions of [rmu-api-core](https://github.com/labcabrera/rmu-api-core): native ESM
with relative `.js` imports, SWC build, Vitest and the hexagonal and CQRS layout described in its README.

`make help` lists the Makefile targets by section:

| Target | What it does |
| --- | --- |
| `make build`, `make lint`, `make format`, `make typecheck` | Compile to `dist/`, ESLint, Prettier, `tsc --noEmit` |
| `make check` | What CI checks before the build: lint, types, unit and end-to-end tests |
| `make test-unit`, `make test-integration`, `make test-coverage` | The unit suite, the end-to-end suite, and both with coverage |
| `make create-image`, `make push-image IMAGE_TAG=<version>` | Build the image locally, or for `linux/amd64` and `linux/arm64` and push it |
| `make compose-up`, `make compose-logs`, `make compose-ps`, `make compose-down` | Run the image on the `rmu-network` Docker network of rmu-platform (needs `.env.docker`, copied from `.env.docker.example`) |
| `make contract-export`, `make contract-check`, `make contract-lint` | Regenerate, verify and lint the OpenAPI contract |
| `make release-create` | semantic-release from a clean `develop` into `master`; `RELEASE_BUMP=patch\|minor\|major` forces the version |

Commit messages follow Conventional Commits, checked by commitlint in a husky hook.

## Configuration

Configuration is read from the environment and, locally, from `.env`. The Joi schema in `src/config/env.schema.ts`
fails startup on a missing required variable. The main ones:

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | no (`3008`) | HTTP port |
| `RMU_MONGO_NPCS_URI` | yes | MongoDB connection string |
| `RMU_IAM_JWK_URI`, `RMU_IAM_ISSUER_URI`, `RMU_IAM_AUDIENCE` | yes | Validation of access tokens |
| `RMU_IAM_TOKEN_URI`, `RMU_IAM_CLIENT_ID`, `RMU_IAM_CLIENT_SECRET` | yes | Service token for the calls to rmu-api-core |
| `RMU_KAFKA_BROKERS`, `RMU_KAFKA_CLIENT_ID`, `RMU_KAFKA_CONSUMER_GROUP_ID` | yes | Kafka connection and consumer group |
| `RMU_API_CORE_URI` | yes | rmu-api-core, asked for the realms a user reads and writes |

Every variable, with its default, is in [docs/architecture/configuration.md](docs/architecture/configuration.md).

## Testing

```bash
pnpm test        # unit tests (test/unit)
pnpm test:e2e    # the whole application over HTTP on an in-memory MongoDB (test/e2e)
pnpm test:cov    # both suites with the coverage thresholds of vitest.config.ts, as CI runs them
```

See [docs/development/testing.md](docs/development/testing.md).

## API and contracts

The contract of the API is [docs/apis/provided/rmu-api-npcs-v1.yaml](docs/apis/provided/rmu-api-npcs-v1.yaml).
It is generated from the controllers and DTOs: after changing them, run `make contract-export` and commit the result;
CI fails when the committed file is out of date. A running service also serves it at `/api-spec`, with the Swagger UI
at `/api-docs`.

## Documentation

Architecture, configuration, persistence, integrations, messaging, security, observability, testing and deployment:
[docs/](docs/index.md).

## Contributing

If you want to contribute:

- Open an issue describing the change.
- Create a branch with a clear name and a PR with description and tests when applicable.
