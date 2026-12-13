-- LFL-185: register the full ETS Volume 3 Practice Test B diagnostic.
-- The resource stays draft until the package receipt records content, key,
-- audio/transcript coverage and deployment acceptance. Registration is
-- additive; it does not create an assignment.
INSERT INTO protefl_resource(code, version, kind, title, status, listening_form_id)
VALUES (
  'ets-volume3-practice-test-b',
  1,
  'diagnostic_package',
  'TOEFL ITP Level 1 · Practice Test B Diagnostic',
  'draft',
  NULL
)
ON CONFLICT (code, version) DO NOTHING;
