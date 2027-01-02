CREATE TABLE learning_station_ask_miko_conversation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL REFERENCES app_user(id) ON DELETE RESTRICT,
  unit_id text NOT NULL CHECK (unit_id = 'sentence-foundations-01-01'),
  stage text NOT NULL CHECK (stage IN ('explore','guided','practice')),
  lesson_revision text NOT NULL CHECK (char_length(lesson_revision) BETWEEN 1 AND 80),
  run_id uuid,
  instance_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (run_id, learner_id) REFERENCES learning_station_run(id, learner_id) ON DELETE RESTRICT,
  FOREIGN KEY (instance_id, run_id, learner_id) REFERENCES learning_station_question_instance(id, run_id, learner_id) ON DELETE RESTRICT,
  CHECK ((stage = 'practice' AND run_id IS NOT NULL AND instance_id IS NOT NULL)
      OR (stage IN ('explore','guided') AND run_id IS NULL AND instance_id IS NULL))
);

CREATE UNIQUE INDEX learning_station_ask_miko_lesson_scope
  ON learning_station_ask_miko_conversation(learner_id, unit_id, stage, lesson_revision)
  WHERE stage IN ('explore','guided');
CREATE UNIQUE INDEX learning_station_ask_miko_practice_scope
  ON learning_station_ask_miko_conversation(learner_id, unit_id, lesson_revision, run_id, instance_id)
  WHERE stage = 'practice';

CREATE TABLE learning_station_ask_miko_message (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES learning_station_ask_miko_conversation(id) ON DELETE RESTRICT,
  sequence_number integer NOT NULL CHECK (sequence_number > 0),
  message_role text NOT NULL CHECK (message_role IN ('learner','ask_miko')),
  message_text text NOT NULL CHECK (char_length(message_text) BETWEEN 1 AND 20000),
  contract_version text NOT NULL CHECK (contract_version = 'learning-station-ask-miko-message.v1'),
  prompt_version text,
  provider_name text,
  model_name text,
  client_message_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (conversation_id, sequence_number),
  UNIQUE (conversation_id, client_message_id),
  CHECK ((message_role = 'learner' AND prompt_version IS NULL AND provider_name IS NULL AND model_name IS NULL)
      OR (message_role = 'ask_miko' AND prompt_version = 'ask-miko-learning-station.2027-01-02.v1'
          AND provider_name = 'openai' AND model_name IS NOT NULL))
);

CREATE INDEX learning_station_ask_miko_message_order
  ON learning_station_ask_miko_message(conversation_id, sequence_number);

CREATE FUNCTION learning_station_ask_miko_evidence_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Learning Station Ask Miko conversation evidence is append-only';
END;
$$;

CREATE TRIGGER learning_station_ask_miko_conversation_no_update
  BEFORE UPDATE OR DELETE ON learning_station_ask_miko_conversation
  FOR EACH ROW EXECUTE FUNCTION learning_station_ask_miko_evidence_immutable();
CREATE TRIGGER learning_station_ask_miko_message_no_update
  BEFORE UPDATE OR DELETE ON learning_station_ask_miko_message
  FOR EACH ROW EXECUTE FUNCTION learning_station_ask_miko_evidence_immutable();

ALTER TABLE ask_miko_generation
  ADD COLUMN learning_station_message_id uuid REFERENCES learning_station_ask_miko_message(id) ON DELETE CASCADE;
ALTER TABLE ask_miko_generation DROP CONSTRAINT ask_miko_generation_check;
ALTER TABLE ask_miko_generation ADD CONSTRAINT ask_miko_generation_scope_check
  CHECK (num_nonnulls(visitor_id, learner_id, learning_station_message_id) = 1
     AND message_id = coalesce(visitor_id, learner_id, learning_station_message_id));

COMMENT ON TABLE learning_station_ask_miko_conversation IS 'Append-only Ask Miko dialogue scoped to one learner, authored lesson revision, stage and, in Practice, one owned run and question.';
COMMENT ON TABLE learning_station_ask_miko_message IS 'Versioned saved learner and generated Ask Miko turns; provider payloads and hidden practice answers are not stored here.';
