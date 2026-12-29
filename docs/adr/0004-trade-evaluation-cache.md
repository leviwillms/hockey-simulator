# ADR-0004 — Reuse read-only trade calculations within one search

**Status:** Accepted  
**Recorded:** 2026-12-29

## Context

In the recorded Phase 3O mature fixture, day 63 consumed 78.37 seconds during AI trade processing. Candidate offers repeatedly queried the same rosters, payroll and constraints.

## Decision

Retain the Phase 3P candidate’s search-local cache for read-only comparisons. Build values lazily, keep offer ordering and arithmetic unchanged, and evaluate the selected deal again against fresh state before mutation. Discard the cache at the end of the search.

## Alternatives considered

Scanning all players for each candidate repeats expensive work. A franchise-wide mutable cache risks stale values after unrelated transactions.

## Consequences

The mature 14-day sample fell from 85.40 to 13.19 seconds. The opening sample rose from 2.96 to 4.29 seconds. Both matched their own baseline final hashes. These results support scoped reuse, with no general speed claim.

## Verification

Repeat opening and mature fixtures with complete state comparisons. Include retained salaries, conditional picks, rejected offers and a changed cap between preview and acceptance. This records candidate behavior, not a release promotion.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
