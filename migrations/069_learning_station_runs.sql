CREATE TABLE learning_station_run (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL REFERENCES app_user(id) ON DELETE RESTRICT,
  unit_id text NOT NULL CHECK (unit_id = 'sentence-foundations-01-01'),
  template_version text NOT NULL CHECK (char_length(template_version) BETWEEN 1 AND 80),
  start_key uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (learner_id, start_key),
  UNIQUE (id, learner_id)
);

CREATE INDEX learning_station_run_learner_created_idx
  ON learning_station_run (learner_id, created_at DESC);

CREATE TABLE learning_station_question_instance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL,
  learner_id uuid NOT NULL,
  ordinal integer NOT NULL CHECK (ordinal > 0),
  question_kind text NOT NULL CHECK (question_kind IN ('authored', 'generated')),
  content_version text NOT NULL CHECK (char_length(content_version) BETWEEN 1 AND 80),
  generator_version text CHECK (generator_version IS NULL OR char_length(generator_version) BETWEEN 1 AND 80),
  snapshot jsonb NOT NULL CHECK (octet_length(snapshot::text) <= 8000),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (run_id, learner_id) REFERENCES learning_station_run(id, learner_id) ON DELETE RESTRICT,
  UNIQUE (run_id, ordinal),
  UNIQUE (id, run_id, learner_id),
  CHECK ((question_kind = 'authored' AND generator_version IS NULL)
      OR (question_kind = 'generated' AND generator_version IS NOT NULL))
);

CREATE INDEX learning_station_instance_order_idx
  ON learning_station_question_instance (run_id, ordinal);

CREATE TABLE learning_station_response_event (
  id bigserial PRIMARY KEY,
  run_id uuid NOT NULL,
  instance_id uuid NOT NULL,
  learner_id uuid NOT NULL,
  idempotency_key uuid NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('answer', 'revision', 'uncertainty', 'clue', 'reveal', 'advance')),
  event_data jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (octet_length(event_data::text) <= 4000),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (run_id, learner_id) REFERENCES learning_station_run(id, learner_id) ON DELETE RESTRICT,
  FOREIGN KEY (instance_id, run_id, learner_id) REFERENCES learning_station_question_instance(id, run_id, learner_id) ON DELETE RESTRICT,
  UNIQUE (run_id, idempotency_key)
);

CREATE INDEX learning_station_event_instance_order_idx
  ON learning_station_response_event (instance_id, id);

CREATE FUNCTION learning_station_evidence_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'learning station evidence is append-only';
END;
$$;

CREATE TRIGGER learning_station_run_no_update
  BEFORE UPDATE OR DELETE ON learning_station_run
  FOR EACH ROW EXECUTE FUNCTION learning_station_evidence_immutable();
CREATE TRIGGER learning_station_instance_no_update
  BEFORE UPDATE OR DELETE ON learning_station_question_instance
  FOR EACH ROW EXECUTE FUNCTION learning_station_evidence_immutable();
CREATE TRIGGER learning_station_event_no_update
  BEFORE UPDATE OR DELETE ON learning_station_response_event
  FOR EACH ROW EXECUTE FUNCTION learning_station_evidence_immutable();

COMMENT ON TABLE learning_station_run IS 'Append-only learner-created Learning Station practice runs, separate from formal Test Center assessments.';
COMMENT ON TABLE learning_station_question_instance IS 'Exact immutable authored or generated question snapshots, including private server answer basis.';
COMMENT ON TABLE learning_station_response_event IS 'Append-only learner answers, uncertainty, clue, reveal and question-advance events; no telemetry.';
