-- LFL-185: publish the full Practice Test B diagnostic after the package
-- verifier and deployment checks passed. This changes catalogue visibility
-- only; it does not create an assignment or alter existing attempts.
UPDATE protefl_resource
SET status = 'published',
    title = 'TOEFL ITP Level 1 · Practice Test B Diagnostic'
WHERE code = 'ets-volume3-practice-test-b'
  AND version = 1;
