# Integrations

This document describes the external APIs rmu-api-npcs consumes. It is intended for developers of the service and of the API it calls.

## Overview

An NPC belongs to a realm, and realms are kept by rmu-api-core, together with who owns them and who they are shared with. The service asks rmu-api-core with synchronous REST calls, always with the service token it gets from Keycloak with client credentials:

- `GET /realms/{id}`, when an NPC is created in a realm, to check that the realm exists. A `404` means it does not, and the creation is rejected with a `400`.
- `GET /realms/access?userId=`, the level (`read`, `write` or `manage`) a user has on each realm it reaches. The answer is kept in memory for 30 seconds per user, so a share that is removed can take that long to show here. Concurrent requests of one user share one call. A failed call is not kept.

Administrators manage every NPC, and global NPCs need no realm, so neither case calls rmu-api-core.

Every call has a timeout of `RMU_HTTP_TIMEOUT_MS`: no answer in time is a `504` `upstream-timeout`, and an API that is down or fails is a `502`. The request that needed the answer fails with that error: access is never granted on a failure.

The client is `src/modules/npcs/infrastructure/api-clients/api.realm.adapter.ts`, behind the `RealmPort`. It uses `shared/infrastructure/http/http-client.ts` and `shared/infrastructure/security/token.service.ts`.

## Consumed APIs

| API | Purpose | Owner | Contract |
| --- | --- | --- | --- |
| rmu-api-core | Realms, and the level of a user on each of them. | RMU Engine | `docs/apis/provided/rmu-api-core-v1.yaml` of rmu-api-core. |

This contract is not copied to `docs/apis/consumed/`.

## Consumers of this API

The RMU Engine frontends, and rmu-api-strategic and rmu-api-tactical, which read the NPCs that take part in a campaign or a combat.
