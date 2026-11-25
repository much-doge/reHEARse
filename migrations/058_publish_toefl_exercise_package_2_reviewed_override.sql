-- LFL-162: owner explicitly overrode the acceptance hold on 2026-11-26 so
-- the reviewed package can be tested through the authenticated teacher flow.
UPDATE protefl_resource
SET status = 'published',
    published_at = COALESCE(published_at, now())
WHERE code = 'toefl-exercise-package-2-reviewed'
  AND version = 2
  AND status = 'hidden';
