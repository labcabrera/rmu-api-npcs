# Messaging

This document describes the Kafka topics rmu-api-npcs produces and consumes. It is intended for developers of the service and of the services that exchange events with it.

## Overview

The service publishes an event whenever an NPC is created, changed or deleted, and reads the deleted realms of rmu-api-core to delete their NPCs. There is no AsyncAPI contract for these topics yet.

Every event is JSON with the same envelope: `eventType`, `eventVersion`, `eventTime`, `producer` (the value of `RMU_KAFKA_CLIENT_ID`) and `data` with the state of the entity.

## Produced topics

Topic names are `internal.rmu-npcs.<aggregate>.<event>.v1`.

| Topic | Key | Schema | Contract |
| --- | --- | --- | --- |
| `internal.rmu-npcs.npc.created.v1` | None | JSON, the NPC | None |
| `internal.rmu-npcs.npc.updated.v1` | None | JSON, the NPC | None |
| `internal.rmu-npcs.npc.deleted.v1` | None | JSON, the NPC as it was | None |

A `PATCH` that changes nothing publishes nothing.

## Consumed topics

The consumer group is the value of `RMU_KAFKA_CONSUMER_GROUP_ID`, `rmu-api-npcs-consumer` in the example files.

| Topic | Consumer group | Schema | Purpose |
| --- | --- | --- | --- |
| `internal.rmu-core.realm.deleted.v1` | `rmu-api-npcs-consumer` | JSON, the realm in `data` | Deletes the NPCs of the deleted realm, one at a time, publishing an `npc.deleted` for each. |

## Delivery and ordering

Messages have no key. The producer chooses the partition itself, from a hash of the entity id over `RMU_KAFKA_DEFAULT_PARTITIONS`, so the events of one entity keep their order.

Events are published after the change is saved, outside any transaction. A publication that fails is logged and the request succeeds, so a consumer can miss an event.

## Error handling

The service defines no dead letter topics and no retry topics. The consumer logs a failure with the id of the realm and does not throw it again, so a permanent error cannot block the partition. An event without a realm id is logged and skipped. Deleting the NPCs of a realm can be repeated: a second delivery finds none left.
