# ADR-0007 — Commit incremental checkpoints to local storage

**Status:** Superseded on 2026-12-29 by [ADR-0015](0015-browser-sqlite.md)

**Recorded:** 2026-12-29

## Context

The audited save grew from 10.46 MB to 93.20 MB across two different franchise stages. The prototype serializes the full world on the UI thread and writes the same string to two storage mechanisms.

## Decision

Use one transactional adapter per build. Target IndexedDB in the browser and SQLite in installed apps. Atomically commit changed records, removals, new history, the revision, RNG, pending decisions and command receipt. Start with checkpoints at decisions, phase changes and at most seven simulated days apart.

## Alternatives considered

Full snapshots simplify recovery but rewrite unchanged histories. Event-only replay would require maintaining every historical rule version to reconstruct a save.

## Consequences

The UI must distinguish progress from durable completion and display the last saved date. If storage fills, stop mutations, retain the prior checkpoint and offer retry or export from the consistent in-memory world.

## Verification

Accept after injecting quota exhaustion, process termination and concurrent-tab conflicts. Recovery must yield either the old or new complete revision. Measure end-to-end commit latency on both adapters.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
