# ADR-0001 — Record project decisions in numbered ADRs

**Status:** Accepted  
**Recorded:** 2026-12-29

## Context

Architecture, simulation rules and release plans evolve at different speeds. A design document can describe the intended system while losing the reason a choice was made. The project owner requested a numbered history.

## Decision

Keep one Markdown record in `docs/adr/` for each durable decision. Include choices that affect gameplay, calibration, data, compatibility, technology, releases or project policy. Assign a permanent four-digit ID, starting with this record. Use the [index](README.md) and [template](template.md) for every new proposal.

## Alternatives considered

Commit messages are useful for tracing code but scatter rationale. A single editable design document makes it hard to tell which choices still apply.

## Consequences

Every decision has a stable link. Contributors must maintain the index and cross-link replacements. Routine edits that implement an existing decision can cite its ID.

## Verification

Before merging a change, verify that each new decision has an indexed record and that the change cites the relevant IDs. Preserve an accepted record’s reasoning when replacing it.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
