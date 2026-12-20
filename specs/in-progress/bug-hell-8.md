---
status: approved
approved: 2026-12-20T12:00:53.000971806Z
kind: bug
---

## Summary

Sentry issue `HELL-8` is a real bug in `bborbe/backup` at `pkg/action-backup.go:35`, filed automatically by the sentry-fix-agent from the High/High real bug deep verdict — that verdict is the approval gate, so this spec is approved rather than drafted.

## Problem

NewBackupAction (bborbe/backup/pkg/action-backup.go:35-52) unconditionally calls sentryClient.CaptureException for every executor error, so the expected BackupAlreadyRunningError sentinel from the shared only-once executor is reported to Sentry once per target (28 events now, also seen from the cron path).

## Reproduction

The implicated source location from the deep verdict is `pkg/action-backup.go:35` in `bborbe/backup` (resolution rule: `candidate position 1 (bborbe/backup)`), Sentry issue `HELL-8`.

## Recommended Fix

In NewBackupAction (and symmetrically NewCleanAction), check errors.Is(err, BackupAlreadyRunningError) before CaptureException, skip Sentry reporting, downgrade the log, and break out of the target loop; add unit tests asserting zero captures.
