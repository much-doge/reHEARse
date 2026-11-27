# LFL-164 Debian dev1 showcase deployment

Date: 2026-11-27 19:07 WIB (Asia/Jakarta)
Trigger: Countryroad/Proxmox host unavailable after a PLN power interruption.
`https://rehearse.najala.org/` returned Cloudflare 530; `pantau.najala.org`
recorded the check down from 18:31 WIB.

Environment: Debian laptop fallback at `https://dev1-rehearse.najala.org`,
Docker Compose project `rehearse`, origin `http://127.0.0.1:3000`.

## Release

- Application: local `main` HEAD `759c04d`, 93 commits ahead of
  `origin/main` `12f9453`.
- Image: `rehearse-app:759c04d`,
  digest `sha256:e5934ea239dfed048f638155cdb0b29c24e575be525e83b71c344884a5b085a1`.
- Migrator image: `rehearse-migrate`.
- Build: Next.js 16.3.4 production build completed inside the image build.

The previous local image `rehearse-app:7a1d0ef` remains available for rollback.

## Database

The existing `listening_db_v18` volume was retained; this is the old laptop
dump, not a fresh clone of the hosted database.

- Pre-migration state: migration `041_diagnostic_assignment_scope_guard.sql`.
- Backup: `backups/dev1-pre-759c04d.dump`, 2.5 MB, custom format, mode 0600,
  ignored by Git, validated with `pg_restore --list` (389 TOC entries).
- Applied: migrations 042 through 058, including the Test Center seeds and
  TOEFL Exercise Package 2 publication; final migration
  `058_publish_toefl_exercise_package_2_reviewed_override.sql`.
- Counts before and after: 69 `app_user`, 50
  `protefl_resource_assignment`, 57 `protefl_attempt`, 3,157
  `protefl_attempt_event`, 49 `protefl_diagnostic_attempt`, 36
  `protefl_diagnostic_result`.

## Configuration

- `compose.yaml` plus ignored mode-0600 override
  `.secrets/dev1-showcase-override-20261127.yaml`.
- The override pins `SESSION_COOKIE_SECURE=true` and a freshly generated
  `SESSION_SECRET` (stored in
  `.secrets/dev1-showcase-session-20261127.txt`, mode 0600). Rotating the
  secret invalidates prior sessions.
- `seed-demo` was deliberately not run: it would reset the three demo account
  passwords to the repository defaults, undoing the emergency rotation.
- Restart command:

```text
docker compose -f compose.yaml \
  -f .secrets/dev1-showcase-override-20261127.yaml up -d --no-deps app
```

## Verification

- Container `rehearse-app-1`: healthy, image digest above.
- Local `/api/health`: HTTP 200, `health.v1`.
- Public `https://dev1-rehearse.najala.org/api/health`: HTTP 200, `health.v1`.
- Public `/`: 200; `/login`: 200; `/test-center/teaching`: 307 to sign-in.
- Application logs show Next.js ready with no startup error.
- Cloudflare tunnel was already connected; the site returned 502 until the app
  started and 200 afterwards.

## Not verified

- Authenticated teacher or learner browser journey.
- Classroom playback, microphone/recording, and Windows SEB.
- Candidate attempt, result, or assignment data beyond the preserved counts.
- Hosted/Countryroad recovery; this deployment is the laptop fallback only.

## Rollback

Stop the app and recreate it from `rehearse-app:7a1d0ef`, or leave the app
stopped. The database migrations are additive; restore
`backups/dev1-pre-759c04d.dump` only for disaster recovery. The secure-cookie
override is required for the tunnel; running plain `compose.yaml` would start
the app with `SESSION_COOKIE_SECURE=false` and the development secret.

## Update 19:17 WIB — Ask Miko provider enabled

`FEEDBACK_PROVIDER=openai` with `OPENAI_MODEL=gpt-5-nano`, medium reasoning,
4,000-output cap, and the standard 60 s/90 s provider timeouts. The OpenAI
project key is stored only in `.secrets/openai-20261127.txt` (mode 0600,
ignored) and injected through the same ignored override; it is not committed.

A live public `POST /api/ask-miko/teaser` returned HTTP 200 with a grounded
Indonesian explanation in 9.8 s and no provider error. The earlier
template-mode state above remains as recorded.
