# ADR-0011 — Share screen logic and adapt layouts to the device

**Status:** Proposed  
**Recorded:** 2026-12-29

## Context

The information needed to approve a trade is the same on a phone and a desktop. Two wide tables, hover hints and keyboard shortcuts do not fit every screen.

## Decision

Share the command contract, view models and reusable controls. Present two teams side by side on desktop and switch between them on phones while keeping the offer summary visible. Keep sorting, cap warnings, player details and confirm actions accessible by touch and keyboard.

## Alternatives considered

Separate platform UIs duplicate rule presentation. Shrinking the desktop view hides information needed for consequential actions.

## Consequences

Layouts need independent usability tests. Introduce TypeScript at the boundary first. Framework selection, including React, remains open.

## Verification

Accept after users can evaluate the same cap-constrained trade, inspect a player and edit a lineup on phone, tablet and desktop with text scaling enabled. Verify equal commands and visible validation errors.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
