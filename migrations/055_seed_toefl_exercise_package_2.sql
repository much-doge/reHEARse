-- LFL-161: owner-authorized package-1077 reconstruction under its public name.
-- Preserve all existing resources, attempt pins, answers and results. Seed no assignments.
INSERT INTO protefl_resource(code, version, kind, title, status, listening_form_id)
VALUES ('toefl-exercise-package-2', 1, 'diagnostic_package',
        'TOEFL Exercise Package 2', 'draft', NULL)
ON CONFLICT (code, version) DO NOTHING;
