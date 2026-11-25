-- LFL-162: publish the immutable reviewed edition and stop offering v1 for new assignments.
-- Existing v1 assignments and attempts remain pinned and accessible.
INSERT INTO protefl_resource(code, version, kind, title, status, listening_form_id, published_at)
VALUES ('toefl-exercise-package-2-reviewed', 2, 'diagnostic_package',
        'TOEFL Exercise Package 2 — Reviewed', 'published', NULL, now())
ON CONFLICT (code, version) DO NOTHING;

UPDATE protefl_resource
SET status = 'hidden'
WHERE code = 'toefl-exercise-package-2'
  AND version = 1
  AND status = 'published';
