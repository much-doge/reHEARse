-- LFL-124 / D052: distinct provisional classroom exercise; no assignments.
-- Preserve all existing resources, attempt pins, answers and results.
INSERT INTO protefl_resource(code, version, kind, title, status, listening_form_id)
VALUES ('toefl-exercise-package-1', 1, 'diagnostic_package',
        'TOEFL Exercise Package 1', 'draft', NULL)
ON CONFLICT (code, version) DO NOTHING;
