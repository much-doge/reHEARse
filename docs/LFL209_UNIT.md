# LFL-209 · Finding the Complete Subject
Scope is unit 01.01 only. Keep the existing teacher assignment and immutable
submission paths. Video and framework extraction are deferred. No stage quota.
Use the question a beginner needs answered as the basis for each stage.
Teach the reason for the subject, show the head inside a larger group, contrast
an introductory phrase, model the method, then support independent application.
Display the subject boundary and head after success. Explain phrase function
separately from word class. Do not disclose future answers. Provide a visible
question invitation, saved rounds with a purpose and a return path. Celebrate
revision and independent application separately. Never infer ability from volume.
Only link to available materials. Retain an explicit exit and a way back.

## Decisions for the next session
The current run is a persistence and resume boundary. It is not the unit memory.
Use recent compatible evidence from this learner and this unit across runs,
including guided submissions. Use guided misses as scaffolding signals only.
An independent check uses three contrasting examples, never a forced number
of practice rounds. Keep a fresh check separate from replay. A successful
revision remains a valuable revision. Avoid ratio levels, including hidden ones.
Keep history compatible with existing run IDs. Do not migrate or rewrite them.

Later examine which pieces are useful across a second material before extracting
anything. Candidates include a navigable finish, nested annotation spans,
contrasting examples, evidence windows and assistance-aware recommendations.
Keep subject-specific grammar, item validation and prompts local for now.

## Implementation notes and evidence

The next round considers up to 80 recent question snapshots for the same
learner, unit and compatible version. Guided evidence uses the latest response
per step within 14 days, after the last attempted generated item. Checkpoints
draw three fresh sentences from reviewed patterns. Exhaustion returns
check_exhausted rather than relabelling a replay as fresh. A return milestone
requires successful checks at least 24 hours apart. These are choices for
this unit, open to revision after classroom observation.

Ask Miko uses the shared chat presentation with bounded subject explanations
and optional intent routing. It does not persist a new chat transcript.
Keep related lesson links limited to available materials.

Authenticated local Chromium on PostgreSQL 18 through migration 072 covered
instruction, Ask Miko, checkpoint before and after answering, narrow layout,
reload and ten more items. Separate journeys reproduced a prior omitted
modifier and a guided verb error influencing later rounds across visits.
Live classroom review and production verification remain open.

## Production receipt

Owner authorized live review. Local and verified origin/main release
a385441e92e66fe303d270ec3fb19ed9a3b4bc77 includes c20d2c4 (receipt only),
5038385 (Alt lesson) and a385441 (integration). No runtime changes held.
PCT128 previous lfl208-b7c0cbf matched Git archive by full regular-file
manifest 327a1093414c62d939d29ae544f191d366fedfe16099e3beb6b9858b18a63241.
Candidate /opt/rehearse/.releases/lfl209-a385441 matched Git archive
0c8fdf25e65561c38a6e06a3bd6112cc9c705f51860f5634c017e1cd6789dedf.
Both Compose configs passed. PostgreSQL dump catalog verified before switch.
Migration 072 unchanged. Both running SHA-256 image IDs matched the build.

- App fb951a4e0625c83c0c31b38827128ecee0929703de22b3aac47b647097c47a06
- Scheduler db8da1d4fc777d0b1da97c4c7685fe2dda3073d2b5c12ba796398515ba53020b

Both healthy. Public health and Ask Miko teaser passed. Anonymous lesson
redirected to login and API returned 401. Public 3978xr3_ifk9g.js matched
image SHA-256 6c1466b3d84f423c6edaac48c2c4990c3c6c6e4806e8b6596e9163e5ce598962.
Authenticated journeys were local. Owner live review remains open.
Rollback using previous release Compose file, project rehearse, existing
production env and REHEARSE_IMAGE_TAG=lfl208-b7c0cbf with up -d --no-deps
--no-build --wait app ask-miko-retention-scheduler. Keep data and 072.
Recheck health, provider, image IDs and access controls.
