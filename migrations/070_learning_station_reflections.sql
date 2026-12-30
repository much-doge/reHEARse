CREATE TABLE learning_station_reflection (
  id bigserial PRIMARY KEY,
  run_id uuid NOT NULL,
  learner_id uuid NOT NULL,
  through_event bigint NOT NULL,
  contract_version text NOT NULL,
  source text NOT NULL CHECK (source IN ('model','local')),
  lines jsonb NOT NULL CHECK (jsonb_typeof(lines)='array' AND octet_length(lines::text)<8000),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (run_id,learner_id) REFERENCES learning_station_run(id,learner_id),
  UNIQUE (run_id,through_event,contract_version)
);
CREATE TRIGGER learning_station_reflection_immutable BEFORE UPDATE OR DELETE ON learning_station_reflection
  FOR EACH ROW EXECUTE FUNCTION learning_station_evidence_immutable();
CREATE TABLE learning_station_help_window (
  learner_id uuid PRIMARY KEY REFERENCES app_user(id) ON DELETE CASCADE,
  opened_at timestamptz NOT NULL DEFAULT now(),
  requests integer NOT NULL
);
