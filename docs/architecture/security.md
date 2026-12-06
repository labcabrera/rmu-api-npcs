# Security

This document describes how rmu-api-npcs authenticates and authorizes requests and protects secrets and sensitive data. It is intended for developers and security reviewers.

## Overview

The service exposes a REST API to the RMU Engine frontends and to other RMU APIs, consumes Kafka events and calls rmu-api-core. Every REST operation needs a valid access token except `GET /v1/health`, an operational endpoint outside the contract. Requests pass through `helmet`, a request limit per client IP and, when `RMU_CORS_ORIGINS` is set, CORS for those origins only.

## Inbound authentication

REST requests carry an OAuth 2.0 bearer access token issued by the Keycloak realm of RMU. The service validates its RS256 signature against the JWKS of `RMU_IAM_JWK_URI`, its issuer (`RMU_IAM_ISSUER_URI`), its audience (`RMU_IAM_AUDIENCE`) and its expiry. The keys are cached.

Kafka events are not authenticated by the service: access to the broker is restricted by the network it runs in.

## Authorization

Permissions come from the `groups` claim of the token and from the realm an NPC belongs to:

| Who | What it allows |
| --- | --- |
| `rmu-user` | Create NPCs in the realms it writes in, and read, change and delete NPCs as its level on their realm allows. |
| `rmu-admin` | Everything, on every NPC. |

A token with neither group reads what its realms allow and creates nothing.

An NPC takes the level the caller has on its realm, which rmu-api-core answers (owner, shares and the rest of what it considers):

- `read` on the realm reads and lists its NPCs.
- `write` on the realm, or more, also creates NPCs in it and changes and deletes them.
- A public NPC is part of the shared catalog of creatures: it is read with its realm, and only an administrator creates, changes or deletes one, or makes an NPC public.
- An NPC without a realm is global: every user reads it, and only an administrator creates, changes or deletes one.
- The `owner` of an NPC is who created it, and gives no permission.

Listings return only the NPCs the caller reads, and every NPC in a response carries `access` (`read`, `write` or `manage`). Creating an NPC in a realm the caller does not read is a `400` `realm-not-readable`; in one it only reads, a `403` `realm-not-writable`; without a realm and without `rmu-admin`, a `403` `global-entity-admin-only`.

The checks run in the command and query handlers, through the `NpcGuardPort`. The level on a realm is asked once per user and kept for 30 seconds (see [Integrations](integrations.md)).

The encounter tables, their settings and the resolution of an encounter are open to any authenticated user.

The contract declares the scopes `read` and `write`, but the service does not check scopes.

## Outbound credentials

Calls to rmu-api-core use a service token obtained from Keycloak with the client credentials flow (`RMU_IAM_TOKEN_URI`, `RMU_IAM_CLIENT_ID`, `RMU_IAM_CLIENT_SECRET`), cached until shortly before it expires. The connections to MongoDB and Kafka use what their connection settings carry.

## Secrets management

| Secret | Store | Injection |
| --- | --- | --- |
| `RMU_IAM_CLIENT_SECRET` | Environment of the deployment | Environment variable at start-up |
| `RMU_MONGO_NPCS_URI` | Environment of the deployment | Environment variable at start-up |

No rotation procedure is defined.

## Sensitive data

The service stores the Keycloak id of the user who created each NPC. It stores no email addresses, passwords or payment data. Error responses carry a stable code and a message, never a stack trace.

## API security profile

Frontend-to-backend for the RMU Engine frontends, which sign in with Authorization Code and PKCE, and backend-to-backend for the calls between RMU APIs. No exceptions are recorded.
