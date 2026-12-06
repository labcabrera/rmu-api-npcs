# Persistence

This document describes how rmu-api-npcs stores its data. It is intended for developers and for whoever administers the database.

## Database

MongoDB, reached through Mongoose with the connection string of `RMU_MONGO_NPCS_URI`. Locally it is the `rmu-mongo` container started from rmu-platform. The end-to-end tests use an in-memory server.

## Schema ownership

The service owns the `rmu-npcs` database. The other RMU APIs get this data through the REST API and its events. The generic creatures and the encounter tables are written into the database by import scripts kept outside this repository, not through the API.

## Data model

| Collection | Content |
| --- | --- |
| `npcs` | NPCs and creatures: their stat block, the realm they belong to, who created them and, for the imported ones, the book entry they come from. |
| `encounter-tables` | Encounter tables, with their subtables and rows. Read-only for the service. |
| `encounter-settings` | One document with the modifiers, differentials and special situations of the encounter check. Read-only for the service. |

An NPC carries `id`, `owner`, `version`, `createdAt` and `updatedAt`. Its `realmId` is indexed: listings filter by the realms the caller reads, and a deleted realm takes its NPCs with it. The blocks of the stat block (attacks, skills, movement and the rest) are stored as plain objects, whose shape the request DTOs validate.

Writes use optimistic concurrency: an update is applied only while the stored `version` is still the one that was loaded, and each write adds one to it.

## Migrations

The service runs no migrations at start-up. Mongoose creates the collections and indexes it declares. Changes to stored documents are scripts applied with `make mongo-migrate` of rmu-platform, which records the ones already run.

## Data retention

An NPC is kept until a user who writes in its realm or an administrator deletes it, or until its realm is deleted in rmu-api-core. There is no scheduled purge.
