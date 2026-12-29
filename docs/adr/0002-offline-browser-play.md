# ADR-0002 — Keep single-player careers playable offline in a browser

**Status:** Accepted  
**Recorded:** 2026-12-29

## Context

The prototype runs locally in a browser. Players need a simple way to try the game while desktop and mobile editions evolve.

## Decision

Retain browser play as a permanent target. Keep simulation and saves local so a single-player career can run without an account or a live simulation service. For hosted play, make the required build and data available offline after setup.

## Alternatives considered

A native-only release would remove link-based access. A server-authoritative league would require connectivity and operating a service for every career.

## Consequences

The web build must remain usable independently. Hosting, installation and cache updates need separate tests. Cross-device play starts with explicit file transfer.

## Verification

On a clean device, load the hosted build, wait for offline readiness, disable networking, close and reopen it, advance a franchise and reload the saved result. The current standalone build is the fallback until this works.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
