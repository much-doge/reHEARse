-- LFL-168: publish the corrected v3 edition under the public title, without
-- exposing internal review wording. Existing v2 assignments and attempts stay
-- pinned to their content hash and remain readable; v2 stops being offered for
-- new assignments.
INSERT INTO protefl_resource(code, version, kind, title, status, listening_form_id, published_at)
VALUES ('toefl-exercise-package-2-v3', 3, 'diagnostic_package',
        'TOEFL Exercise Package 2', 'published', NULL, now())
ON CONFLICT (code, version) DO NOTHING;

UPDATE protefl_resource
SET title = 'TOEFL Exercise Package 2',
    updated_at = now()
WHERE code = 'toefl-exercise-package-2-reviewed'
  AND version = 2;

UPDATE protefl_resource
SET status = 'hidden',
    updated_at = now()
WHERE code = 'toefl-exercise-package-2-reviewed'
  AND version = 2
  AND status = 'published';
