# ADR-0019 — Version the generated player and staff name lists

**Status:** Accepted on 2026-12-29

## Context

Phase 3P embeds two ordered player name lists and two staff lists directly in the engine. Moving or reordering entries affects the names selected by an existing seed. A generated name can be shared by multiple players.

## Decision

Ship [version 1](../../data/seeds/names-v1.json) as an immutable reference dataset, preserving all entries and their order. Read it once per engine load in Node and bundle the same data into both offline builds. Keep the assigned name on the player or staff record and use the stable ID for references. Retain imported names. Record the name dataset version on the franchise. Saves without that field use version 1. Reject unsupported versions before migration.

## Alternatives considered

Reading SQLite for each new player would add I/O to the simulation. Copying every list into every franchise would duplicate static data. Recomputing names from indexes on load could rename existing players or overwrite imported identities.

## Consequences

Expansion, nationality-specific distributions and changes to list ordering require a new version and a compatibility plan. The generator uses the original number and order of random draws. This decision alone does not isolate prospect generation from the game simulation.

## Verification

Check known player and staff names, compare browser and Node outputs and RNG state, and reload a save missing the version. Compare existing generated worlds before and after extraction with only the version field excluded.

[Decision register](README.md) · [Deterministic simulation](0003-deterministic-simulation.md)
