# ADR-0013 — Require performance and parity evidence before adopting Rust

**Status:** Superseded on 2026-12-29 by [ADR-0016](0016-modular-rust-port.md)

**Recorded:** 2026-12-29

## Context

The scoped trade optimization improved one mature workload substantially. Save serialization and UI scheduling are separate problems that a language change alone would leave unresolved.

## Decision

Keep JavaScript as the reference implementation. Profile the worker and persistence changes first. If compute still dominates and misses agreed budgets, prototype one measured hotspot in Rust, targeting WebAssembly on the web and native builds on installed clients. Keep host services outside the domain rules.

## Alternatives considered

A full port upfront would force simultaneous revalidation of every subsystem. Maintaining independent long-term engines would risk diverging rules.

## Consequences

A trial needs repeatable benchmarks, parity fixtures and a rollback path. Rust and WebAssembly remain candidates. A production migration requires a follow-up ADR with measured results.

## Verification

Before adoption, compare identical actions on each runtime for numeric rounding, random draws, ID order, date boundaries and archived history. Report median and tail latency plus peak memory, including host communication costs.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
