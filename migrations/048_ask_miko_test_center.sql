CREATE TABLE ask_miko_question_conversation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES protefl_diagnostic_attempt(id) ON DELETE RESTRICT,
  section text NOT NULL CHECK (section IN ('listening','structure','reading')),
  question_number integer NOT NULL CHECK (question_number > 0),
  package_version integer NOT NULL CHECK (package_version > 0),
  course_profile_id text NOT NULL CHECK (course_profile_id = 'toefl_itp_level_1'),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, section, question_number)
);

CREATE TABLE ask_miko_conversation_message (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES ask_miko_question_conversation(id) ON DELETE RESTRICT,
  sequence_number integer NOT NULL CHECK (sequence_number > 0),
  message_role text NOT NULL CHECK (message_role IN ('learner','teacher','ask_miko')),
  message_text text NOT NULL CHECK (length(message_text) BETWEEN 1 AND 6000),
  contract_version text NOT NULL,
  prompt_version text,
  provider_name text,
  model_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (conversation_id, sequence_number),
  CHECK (
    (message_role = 'ask_miko' AND prompt_version IS NOT NULL AND provider_name IS NOT NULL AND model_name IS NOT NULL)
    OR (message_role <> 'ask_miko' AND prompt_version IS NULL AND provider_name IS NULL AND model_name IS NULL)
  )
);

CREATE INDEX ask_miko_conversation_message_order_idx
  ON ask_miko_conversation_message (conversation_id, sequence_number);
