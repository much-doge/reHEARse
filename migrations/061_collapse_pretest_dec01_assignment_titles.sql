-- One assignment name for the Dec 01 pretest.
--
-- Teacher-entered invite titles carried a per-candidate suffix
-- ("Pretest Dec 01 - <name>"), so a single assignment to TOEFL Exercise
-- Package 1 appeared as nine separate groups in the teaching catalog and as
-- nine different headings to candidates.
--
-- assignment_title is teacher-authored, descriptive, and never used for
-- authorization (see 030_assignment_titles.sql), so collapsing the titles
-- changes grouping and the candidate-facing heading only: access, attempts,
-- timing and delivery scope are untouched.

UPDATE protefl_resource_invite
   SET assignment_title = 'Pretest Dec 01'
 WHERE assignment_title ~* '^pretest[[:space:]]+dec[[:space:]]*0?1[[:space:]]*-[[:space:]]*[^[:space:]]';

UPDATE protefl_resource_assignment
   SET assignment_title = 'Pretest Dec 01'
 WHERE assignment_title ~* '^pretest[[:space:]]+dec[[:space:]]*0?1[[:space:]]*-[[:space:]]*[^[:space:]]';

COMMENT ON COLUMN protefl_resource_assignment.assignment_title IS
  'Teacher-authored title copied from the claiming invite; nullable for legacy assignments and never used for authorization. Titles are the grouping key in the teaching catalog, so keep one title per assignment rather than per candidate.';
