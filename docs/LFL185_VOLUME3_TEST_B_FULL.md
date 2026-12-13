# LFL-185 — ETS Volume 3 Practice Test B full diagnostic

Status: deployed on PCT128 as `rehearse-app:lfl186`; package verifier,
typecheck, full tests and production build passed. Authenticated candidate
playback, human classroom listening/key review and dev1 propagation are pending.

## Identity

- Package code: `ets-volume3-practice-test-b`
- Directory: `apps/protefl-center/content/ets-volume3-practice-test-b-v1`
- Form: Practice Test B
- Sections: Listening 50, Structure 40, Reading 50
- Candidate title: `TOEFL ITP Level 1 · Practice Test B Diagnostic`

Practice Test A was already registered and published. Test B previously existed
only as the immutable Listening checkpoint
`ets-volume3-practice-test-b-listening`; this work adds the missing Structure
and Reading sections and registers the complete form.

## Source and content

- Owner-authorized book: ETS TOEFL ITP Level 1 Practice Tests, Volume 3.
  Source permission is the owner's 2026-11-08 confirmation recorded in the
  existing Volume 3 package.
- Book PDF retained once at
  `content/ets-volume3-practice-test-a-v1/source/ets-toefl-itp-volume-3.pdf`;
  this package records the adjacent location instead of duplicating the book.
- Structure: book pages 73–81; Q1–15 completion, Q16–40 written expression.
  Every completion prompt has exactly one `_____`; every written-expression
  item carries four tokens with choices A–D and the exact printed underline.
- Reading: book pages 82–103; five passages and Q1–50. Each passage is stored
  line for line with printed margin numbers at 5, 10, 15, 20 and 25; all 140
  passage lines were checked as exact normalized substrings of the source text.
- Answer key: book page 105; 50/40/50 letters.
- Score conversion: the shared source table is retained. Raw Structure 39–40
  have no source row and therefore use the explicitly labelled Volume 1
  Practice Test A crosswalk in the descriptor.
- Listening audio: the existing complete Test B checkpoint recording
  (`practice-test-b-listening.m4a`, 2,094.254 s, AAC); its 50 native answer
  windows and group map are reused unchanged except for the first-item cue
  correction below.

## Listening transcript and timing

- Local faster-whisper `small.en`, CPU `int8`, word timestamps, VAD; no external
  STT service. Full run output: `stt-report.json` in the private working
  directory. Audio duration matched 2,094,254 ms exactly.
- Teacher transcript: 35 groups (30 Part A items, five Part B/C groups) and 50
  question cues. All 85 spoken segments were checked as exact normalized
  substrings of the published Listening script. This is the teacher-review
  source; it is not exposed to candidates.
- Timing map: all 50 answer windows retain the native acoustic map; package
  verifier confirms every question's `answerWindowStartMs` matches its pause
  record. The first question of each Part B/C group had
  `questionAudioStartMs === contextStartMs`, which would make prompt-only
  playback replay the whole passage. Added `spokenQuestionClipStartMs` for
  Q31, Q35, Q38, Q42 and Q47, measured by targeted local STT (1,121,490;
  1,294,340; 1,635,950; 1,823,700; 2,016,060 ms).
- STT boundary audit: all 35 group boundaries and both Part A-to-B and
  Part B-to-C transitions passed. 46/50 spoken question cues matched within the
  1,500 ms tolerance; Q35, Q36, Q47 and Q48 were not detected as cues (Q35 and
  Q47 were then recovered by targeted clip STT and now carry
  `spokenQuestionClipStartMs`). The remaining misses are ASR detection gaps,
  not silent audio; the acoustic answer windows and the published script remain
  the timing/source authority. Part A group-opening deltas in the raw report are
  expected because Part A's map uses the section start as context; they are not
  item offsets.

## Integrity

```
questions  b046f447c7b6afea4714351559261e0409a42493ff0c2e0732f8d59360626fcb
key        4fee1a4a9f2adec64988c85b7efb12411d57b385f7d6021fb90707c7efeea16d
map        fd2b49837bab67048d3b761d2f55e9831cd082b8d0852a8b47203b109e0f518a
transcript 5caca85a900578bc0931847dbc3b50eb75e4ebff98fbf02f3e540f6eb8629020
audio      232924d9f6e6e2e3bb2f105f8fb75571eee1ff1704c1e3e8e0296608552266a8
manifest   854e6d0fdc759066c21aa175adcc8ab4a63628afa4c5df08f0d1ee5a39c0de56
```

## Verification performed

- `python3 apps/protefl-center/scripts/verify-diagnostic-package.py ...`:
  `counts={'listening': 50, 'structure': 40, 'reading': 50}`.
- Scoped ESLint on the descriptor and test: clean.
- `pnpm typecheck`: clean.
- `pnpm test`: 140 files passed, 2 skipped; 648 tests passed, 2 skipped.
- `pnpm build`: production build succeeded; the built standalone tree contains
  the full 33 MB package including audio and teacher transcript.
- Full `pnpm lint` is blocked by an unrelated untracked
  `.worktrees/t_8ce9429b/.next` tree producing 13,744 findings; scoped lint of
  the changed source is clean. This is an existing workspace condition, not a
  package finding.

## Gates and rollback

- Human source key review and all-boundary listening review: pending.
- Authenticated teacher/candidate journey, audio range delivery, full/section
  retake and reset: pending deployment.
- Classroom verification: not claimed.
- The resource is registered as `draft` by migration 063. It becomes visible
  only after the publication migration is applied; rollback is to leave it
  hidden and keep the previous image.

## Deployment — 2026-12-13 16:18 WIB

- Target: PCT128 (`rehearse.najala.org`), release tree
  `/opt/rehearse/.releases/lfl186-985c563`.
- Image: `rehearse-app:lfl186`,
  digest `sha256:71892e9c90eed2429861efdc5b6dfaf5f0c16fdce8bf7882dd71ff179140057a`.
- Migrations: `063_register_volume3_practice_test_b.sql` and
  `064_publish_volume3_practice_test_b.sql`; `app_migration` head is
  `064_publish_volume3_practice_test_b.sql`.
- Database: `ets-volume3-practice-test-b` v1 is `published` with the title
  `TOEFL ITP Level 1 · Practice Test B Diagnostic`.
- Audio object:
  `rehearse/media/test-center/232924d9f6e6f2e3bb2f105f8fb75571/practice-test-b-listening.m4a`,
  read back inside the running app with the app S3 client as 33,870,029 bytes
  and SHA-256 `232924d9f6e6f2e3bb2f105f8fb75571eee1ff1704c1e3e8e0296608552266a8`.
- Public checks: `/api/health` 200, `/` 200, `/login` 200,
  `/test-center/teaching` 307, `/test-center/diagnostic/ets-volume3-practice-test-b`
  307 to login. Container `rehearse-app:lfl186` healthy; startup logs show
  Next ready with no package error.
- Package content present in the running image:
  `metadata/questions-practice-test-b-v1.json` 107,109 bytes.

Authenticated candidate audio/range delivery, teacher catalog rendering, a
complete learner attempt, human key/listening review, dev1 propagation and
classroom verification remain pending. The object path is the established
LFL-160 option-A public-media proxy, not the future private-bucket fallback.

Rollback: copy `/opt/rehearse/.env.production.pre-lfl186` back to
`/opt/rehearse/.env.production`, run `docker compose ... up -d --no-deps app`
to restore the previous image, and set the resource back to `draft` if the
catalog must be withdrawn. Existing attempts and assignments are untouched.
