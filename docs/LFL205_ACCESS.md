# Learning Station access · LFL-205

The owner authorized release after acceptance with teacher assignment required.
Migration 071 grants nobody by default. Teachers and administrators can manage
the shared roster from Dashboard → Learning Station → Manage access. Search by
name or email, verify identity and choose Assign. View assigned shows active
learners. Revoke closes that grant and retains its history. Stale revocation
cannot remove a later assignment. Staff projection remains available.

Every new learner page request, practice read or write, help request and report
requires an active assignment in addition to the existing role and ownership
checks. Previously rendered material may remain visible in an open tab.
Reassignment restores access to the same private evidence. Keep Test Center
assignments separate. Future enrolment keys require separate implementation.

## Production receipt · 30 December 2026

PCT128 runs lfl205-c81ab40 from GitHub main c81ab409b93c2465e07b9550a0dda6a3dd8d797a.
All changes from fe7c07d through c81ab40 included. 482da44 was the prior receipt.
257dde4 and 856fa46 were planning and review. The remaining commits integrated
Learning Station, its UX revisions and teacher assignments. No runtime holds.
Enrolment keys are future work. Personal and classroom verification remain open.

- Previous app and scheduler matched LFL-204. All 1,032 source files and 68
  migrations matched. New archive SHA-256 1c017735cdb4e38f4379e9adeb4027a2c65e346f8f9e1e93287c18fae0c59d02.
  All 1,065 files in /opt/rehearse/.releases/lfl205-c81ab40 matched before and
  after switching. Sorted SHA-256 inventory hash 571732f79bd4529c243e515210ab04c0cf5c2cb640857a970cb2b5394f3369a4.
- Clean staged tree d7287f972f875c4018675bd042e906fa9e6891e1 passed pnpm check
  including 448 tests, three skipped, build and hosted teaser. PG17 and authenticated
  synthetic Chromium at 1366 and 390 passed staff assignment, grant, revoke,
  in-tab rejection, reassign, report replay and revision, vocabulary explanations
  and 24 immediate keyboard cycles. No live account modified.
- Both Compose configs, images, production config, isolated HTTP checks,
  live provider and synthetic station_choices canary passed. Backup
  /opt/rehearse/.backups/pre-lfl205-c81ab40-20261230-215933.dump (0600,
  6,995,460 bytes) passed checksum, listing and full restore decode.
  Activity checks clear before migration and switch. Applied 069–071 only,
  all IDs verified. Zero grants on release. PostgreSQL container unchanged,
  753 attempts, 578 completed and 87 unexpired sessions before and after.
- Healthy app sha256:968f3d11a8267e8b9dcf97dd188d514414440d6c683de36ade4da41857ec0410
  and scheduler sha256:0a1bf5cfb64334484c093245a96812580368ec09a192dff902a42ca815bbdc63.
  Public health 200, protected pages 307, anonymous station and help APIs 401
  private no-store. Live provider and hosted teaser passed after switch.
  Public chunk 3n7p6ujbl2jpz.js matched image SHA-256
  69ea0e196c58628cc9ecd55a7f3ecb166a098417f90117e1e70320c80d3041e6.
- Rollback after activity check with project rehearse, existing production env,
  previous Compose path /opt/rehearse/.releases/lfl204-fe7c07d/compose.production.yaml
  and REHEARSE_IMAGE_TAG=lfl204-fe7c07d. Run up -d --no-deps --no-build --wait
  app ask-miko-retention-scheduler. Retain additive tables and verify health.

## Siwot review routing

In this review the coordinator processed the inbox manually while a Desktop
notification was queued. Acceptance at event 15 was confirmed through input 8.
Two estimated turn reservations consumed the run budget before formal closure.
The paused run has no outstanding review. Do not replay it.

For synchronous review, bind only the remote implementer and read the coordinator
inbox manually. For asynchronous delivery let the watcher deliver the review
without concurrent manual polling. Reserve enough turns for the final acknowledgement.
Check the run, revision, cursor and acceptance before acting on a late notification.
