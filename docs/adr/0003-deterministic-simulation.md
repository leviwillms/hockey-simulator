# ADR-0003 — Preserve deterministic simulation across clients

**Status:** Accepted  
**Recorded:** 2026-12-29

## Context

The current engine runs headlessly and uses seeded randomness. A change in iteration order can alter a trade, the next opponent or an entire season. Comparing only final standings can miss divergence.

## Decision

Use one set of domain rules for all clients. For a fixed rules version, data set, initial state and ordered commands, preserve outcomes and RNG state. Keep display timing, appearance and host storage outside the rules. Run independent audit seeds in parallel before considering parallel work within a single world.

## Alternatives considered

Per-platform rules would duplicate calibration. Allowing the order of asynchronous completions to determine results would make replays unreliable.

## Consequences

Stable identifiers, tie breakers, numeric rounding and iteration order become part of the compatibility contract. Intentional rule changes need their own record, version and updated fixtures.

## Verification

Compare full states after matching commands for unchanged JavaScript behavior. Across storage layouts compare canonical logical records and RNG. Save the first divergent input and report its command.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
