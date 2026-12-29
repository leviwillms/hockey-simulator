# ADR-0015 — Use SQLite on OPFS for browser franchises

**Status:** Accepted on 2026-12-29 by project owner

Replaces the storage proposal in [ADR-0007](0007-incremental-persistence.md).

## Context

A mature Phase 3P save measured 93.20 MB. Serializing the entire world to update a few players makes checkpoint cost grow with history. Browser and installed clients need the same rules for transaction boundaries, migrations and history queries.

## Decision

Use SQLite compiled to WebAssembly in a dedicated browser worker, with a database persisted in the origin private file system (OPFS). Share versioned SQL migrations and transaction semantics with native SQLite. Keep the simulation in memory during advances. Send compact progress to the UI and commit changed records in batches.

Use one writer per franchise. In one transaction check the expected revision, apply changes and deletions, append new history, then store the revision, command receipt, RNG state and pending decisions. Start with checkpoints at decisions, phase transitions and no more than seven simulated days apart. Report the durable date only after commit.

Keep [portable .rink files](0008-portable-franchise-saves.md) independent of the physical database. Validate legacy imports in staging and keep the original until a verified reload. Phase 3P continues to use its existing storage during development.

## Alternatives considered

IndexedDB would avoid a SQLite runtime but require separate query and migration implementations. Direct database transfers would couple compatibility to the physical schema. A remote service would make offline careers depend on synchronization.

## Consequences

Select and test the SQLite virtual file system before setting hosting headers. Probe durable storage during startup. If unavailable, explain the limitation and allow explicit temporary play with export. Never silently present an in-memory session as saved. On quota errors stop writes and offer retry or export. Browser storage can be cleared, so retain user-controlled backups.

## Verification

Test offline reopen, migration from v1, conflicting tabs, full storage and process termination during a transaction. Require recovery of exactly the old or new revision. Compare the logical franchise and next simulated day across web and native. Measure checkpoint latency and memory on both opening and mature saves. This decision approves the target, with implementation and device testing still pending.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
