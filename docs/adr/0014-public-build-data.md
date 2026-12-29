# ADR-0014 — Separate public distribution data from private playtest inputs

**Status:** Proposed  
**Recorded:** 2026-12-29

## Context

The prototype uses real-world reference data and artwork. Public documentation can be shared independently of those inputs. Personal settings, saves and raw imports can also contain information outside the scope of a public build.

## Decision

Use fictional or cleared content for public builds. Maintain a manifest documenting the origin, redistribution basis and attribution for every shipped dataset, logo, font and portrait. Exclude personal defaults, raw imports, private fixtures and credentials from the public repository.

## Alternatives considered

Publishing the working archive wholesale makes it difficult to review embedded content. Requiring network downloads of core assets would undermine offline play.

## Consequences

Release builds need their own repeatable data pack and offline fallbacks. The public repository initially contains documentation only.

## Verification

Accept after reviewing a complete public artifact, including embedded data, against the manifest and verifying that a clean offline launch works without private files.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
