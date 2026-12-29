# ADR-0008 — Keep franchise transfers independent of platform storage

**Status:** Accepted  
**Recorded:** 2026-12-29

## Context

The prototype already exports a JSON `.rink` file. A browser, a phone and a desktop app can each have isolated storage. Players need to carry an existing career between them.

## Decision

Preserve explicit `.rink` export and import, including a reader for version 1. Use a consistent committed revision for normal exports. Keep local display preferences and rebuildable caches out of the portable contract. A transferred save becomes an independent copy.

## Alternatives considered

Copying a database couples saves to a storage engine. Mandatory cloud sync introduces accounts and conflicts before basic transfer works.

## Consequences

Players must transfer the latest copy when changing devices. Version 1 support is a compatibility requirement. A future archive format and automatic synchronization need separate decisions.

## Verification

Transfer a pending injury decision, an in-progress draft with traded picks and a completed season. Check stable IDs, financial obligations, statistics and the next random outcome after resuming.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
