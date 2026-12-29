# ADR-0012 — Ship a hosted PWA and evaluate Tauri for installed apps

**Status:** Proposed  
**Recorded:** 2026-12-29

## Context

Browser links simplify playtesting. Installed apps also need platform file access, lifecycle handling and distribution packages.

## Decision

Start with static HTTPS hosting, a manifest and a service worker that caches a complete version of the essential game files. Activate updates after a checkpoint and session close. Pilot Tauri 2 on Windows, macOS, Linux, iOS and Android with the same web UI. Test native file transfer before store submission.

## Alternatives considered

A standalone file remains useful for private testing but complicates updates and browser storage migration. Independent native clients would multiply implementation and test work.

## Consequences

Platform-specific packaging, signing, webview compatibility and mobile suspension still need testing. Compatibility targets are provisional until exercised on actual devices.

## Verification

Accept the hosted path after offline cold start and safe upgrade tests. Record separate platform outcomes for install, update, suspend, restore and `.rink` transfer. Replace this record if the shell changes.

[Decision register](README.md) · [Architecture overview](../ARCHITECTURE.md)
