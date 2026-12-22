-- LFL-199. Never reinterpret the package timing of an existing attempt.
ALTER TABLE protefl_diagnostic_attempt ADD COLUMN listening_timeline_version smallint NOT NULL DEFAULT 0;
ALTER TABLE protefl_diagnostic_attempt ALTER COLUMN listening_timeline_version SET DEFAULT 1;
