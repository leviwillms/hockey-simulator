# ADR-0009 — Stage and validate versioned save imports

**Status:** Proposed  
**Recorded:** 2026-12-29

## Context

Portable saves can outlive a schema or ruleset. A truncated or unsupported save must not replace a working career.

## Decision

Add a versioned manifest with franchise and revision IDs, schema and rules versions, data pack identity, section sizes and checksums. Stream sections into a staging slot, bound expanded sizes, validate references and rebuild indexes. Activate only after all checks pass. Preserve the original and the last compatible reader.

## Alternatives considered

Overwriting the active save in place risks partial migration. Always bundling application assets increases transfer size and ties saves to artwork.

## Consequences

Imports require temporary storage. Unknown future schemas or missing rulesets need an actionable error. Existing results remain historical facts and must never be resimulated during migration.

## Verification

Accept after validating old JSON saves, future versions, duplicate IDs, missing references, damaged sections, insufficient disk space and interrupted imports. Compare the full logical state after a round trip.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
