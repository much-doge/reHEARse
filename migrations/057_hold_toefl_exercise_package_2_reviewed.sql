-- LFL-162: keep the reviewed package unavailable for new assignments until
-- the remaining human playback and authenticated production gates pass.
UPDATE protefl_resource
SET status = 'hidden'
WHERE code = 'toefl-exercise-package-2-reviewed'
  AND version = 2
  AND status = 'published';
