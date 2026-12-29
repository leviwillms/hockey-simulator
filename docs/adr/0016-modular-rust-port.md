# ADR-0016 — Begin a modular Rust port alongside Phase 3P

**Status:** Accepted on 2026-12-29 by project owner

Replaces the sequencing proposed in [ADR-0013](0013-engine-migration.md).

## Context

The project owner wants the port to start while the existing regression suites can still serve as a reference. A complete rewrite would make it difficult to trace the first difference in a multi-season simulation.

## Decision

Keep the playable JavaScript engine as the reference. Develop independent rules under `rust/` in a domain crate with no UI, clocks, persistence or network access. Compile the same code natively and through a thin WebAssembly adapter. Begin with the saved random stream, faceoff ratings and draw odds, and salary-cap primitives.

For each module, specify input types, rounding, ordering, RNG consumption and the host's responsibilities. Test boundary values, feed identical inputs to both engines, then exercise existing JavaScript scenarios with the ported code in a disposable engine copy. Fail at the first difference and preserve a reproducing seed and action sequence. Keep scalar calls confined to tests. Target whole commands and batched results for production.

## Alternatives considered

Waiting for worker and storage changes would delay cross-language testing. Switching the entire engine at once would put existing behavior and saves at risk.

## Consequences

Temporary duplication requires paired tests for rule changes. Record intentional behavior changes separately. Continue profiling storage, UI and simulation independently. Keep a rollback path and require a separate adoption decision before changing the playable engine.

## Verification

Run native unit tests and WebAssembly comparisons against the JavaScript reference. Compare the saved RNG word, observable results and canonical state after matching commands. Before production adoption, repeat opening and mature benchmarks, including host overhead, memory and tail latency, and test existing saves and pending decisions. Passing rule tests alone establishes no speedup.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
