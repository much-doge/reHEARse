-- LFL-125: new attempts opt in; existing attempts retain their grading/window policy.
ALTER TABLE protefl_diagnostic_attempt ADD COLUMN listening_recovery_policy text NOT NULL DEFAULT 'legacy';
ALTER TABLE protefl_diagnostic_attempt ALTER COLUMN listening_recovery_policy SET DEFAULT 'checkpoint-v1';
CREATE TABLE protefl_diagnostic_playback (
  attempt_id uuid PRIMARY KEY REFERENCES protefl_diagnostic_attempt(id),
  content_hash text NOT NULL,
  timing_map_hash text NOT NULL,
  configuration_hash text NOT NULL,
  session_data jsonb NOT NULL,
  acknowledgements jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- Admin preference is pinned when Listening begins. Learning players are separate.
CREATE TABLE protefl_playback_settings (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  pause_enabled boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES app_user(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO protefl_playback_settings(singleton) VALUES(true);
ALTER TABLE protefl_diagnostic_attempt ADD COLUMN playback_pause_enabled boolean;
