# LFL-160 — Test Center listening audio delivery receipt

Date: 2026-11-29 (Asia/Jakarta). Release: `rehearse-app:lfl160`, commit `3c0ffe7`
plus the build-context and tracing fixes below.

## What changed

- Audio for all 7 registered packages uploaded to `najala-dumpster` under
  `rehearse/media/test-center/<32-hex>/<file>`, SHA-256 in object metadata, key
  derived from package code + audio SHA-256 (D071).
- Descriptors declare `listeningAudioObject`; `files.listeningAudio` and its
  manifest hash are unchanged, so `integrity.contentHash` and every pinned
  attempt still match.
- Both audio routes authorize first, then answer `302` to the object's public
  media URL (option A). The ranged proxy (option B) remains as the fallback when
  `TEST_CENTER_AUDIO_*` points at a private bucket.
- The image no longer carries audio: `outputFileTracingIncludes` filters the
  audio out, the `source/` tree is excluded by pattern, and `.dockerignore`
  keeps the files out of the build context entirely. The tracer follows a
  dynamic package path, so the build-context exclusion is what actually keeps
  the bytes out.

## Verified

- Image `rehearse-app:lfl160` is **180 MB** (previous `lfl168` was 588 MB) and
  contains **0** `.mp3`/`.m4a` files; `apps/protefl-center/content` is 10 MB.
- Storage: ranged GET on real B2 returns 206 with correct `Content-Range` for
  head, mid-file and tail of every package.
- CDN: `archive.najala.org` serves the objects with `cf-cache-status: HIT`,
  `max-age=14400`, 206 ranges, warm 64 KB TTFB 0.1–0.24 s.
- Deployed: `docker ps` shows `rehearse-app-1` on `rehearse-app:lfl160`,
  healthy; `/api/health` 200, `/` 200, `/login` 200,
  `/test-center/teaching` 307, anonymous audio request 401, public
  `https://rehearse.najala.org/` 200, clean startup log.
- Compiled bundle contains the new storage keys and `diagnosticAudioRedirectUrl`.
- Repository: typecheck, lint, `pnpm test` 70 files / 318 tests.

## Not verified

- An authenticated candidate playback: no test credential was available, so the
  `302 → CDN → 206` journey is verified at the storage/CDN layer and in unit
  tests, not yet by a signed-in browser session in production.
- Teacher review audio route under a real teacher session.
- Classroom playback under load.

## Rollback

`REHEARSE_IMAGE_TAG=lfl168` and `up -d --no-deps app` restores the previous
image; the audio is still bundled there. Objects in the bucket can stay.
