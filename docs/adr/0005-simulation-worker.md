# ADR-0005 — Give one background session ownership of franchise writes

**Status:** Proposed  
**Recorded:** 2026-12-29

## Context

Advancing a busy week and serializing a franchise currently compete with input and rendering. Copying a mature world across threads on every click would add more work.

## Decision

Move the session controller and engine to a dedicated Web Worker. Use typed, runtime-validated commands carrying a command ID and expected revision. Send progress, pending decisions and screen-sized query results back. Yield at safe boundaries and check the stored revision on commit. Return the prior receipt for a retry.

## Alternatives considered

Breaking work into main-thread timers still permits stalls inside expensive steps. Multiple concurrent writers would require conflict resolution for every transfer and lineup change.

## Consequences

Direct UI mutations must become commands. A read-only second tab can inspect the committed revision. An installed client can reuse the protocol with a native thread later.

## Verification

Accept after parity tests cover stale writes, double submissions, cancellation and an injury interrupting a 30-day advance. Reopen the saved decision and apply it once. Measure input latency during the run.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
