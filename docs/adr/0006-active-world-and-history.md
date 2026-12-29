# ADR-0006 — Separate active simulation data from career history

**Status:** Proposed  
**Recorded:** 2026-12-29

## Context

The 2035 benchmark counted 12,814 player records, including 5,775 retirees. Routine roster and contract calculations still scan the entire population. Historical statistics must remain available.

## Decision

Keep active entities, future obligations and the recent statistics used by rules in memory. Build ordered indexes by team, contract owner, paying team and scheduled day for read-only batches. Invalidate affected results on mutation. Archive completed seasons, retired careers and game timelines by stable ID for on-demand queries.

## Alternatives considered

Keeping all history in every working set increases scan costs. Deleting old records breaks career totals. Querying persistent storage for every shift adds latency.

## Consequences

A retired player can leave a roster index while a retained salary or buyout obligation remains active. Each rule must declare which recent or historical inputs it needs.

## Verification

Accept after comparing indexed and scan-based results for trades, waivers, affiliate transfers and rollover. Reconcile all career totals and compare equivalent simulation windows in years 1, 10 and 30.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
