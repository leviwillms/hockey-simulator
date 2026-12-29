# ADR-0010 — Drive gamecast from elapsed time and a recorded timeline

**Status:** Proposed  
**Recorded:** 2026-12-29

## Context

The current gamecast adds a fixed interval every 150 ms and rebuilds the visible feed. Late callbacks slow the displayed clock and repeat rendering work.

## Decision

Derive playback time from a monotonic clock and a pause or speed-change anchor. Process each due event once per timeline cursor, update changed counters and render a bounded feed on animation frames. Pause on backgrounding. Keep recorded events available on scroll.

## Alternatives considered

Shorter timers increase work without accounting for delays. Simulating again during replay could change a recorded game.

## Consequences

Playback can catch up after delayed frames. Pause, resume, speed changes and skipping to final need explicit cursor behavior.

## Verification

Accept after injecting a one-second stall, changing speed, backgrounding and skipping to final. Check the event sequence and final box score against the recorded game and verify unchanged franchise state.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
