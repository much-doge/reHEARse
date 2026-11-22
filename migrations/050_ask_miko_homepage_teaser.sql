CREATE TABLE ask_miko_teaser_session (
  session_hash char(64) PRIMARY KEY CHECK (session_hash ~ '^[0-9a-f]{64}$'),
  exchange_count integer NOT NULL DEFAULT 0 CHECK (exchange_count BETWEEN 0 AND 3),
  created_at timestamptz NOT NULL DEFAULT now(),
  retention_expires_at timestamptz NOT NULL,
  CHECK (retention_expires_at > created_at)
);

CREATE TABLE ask_miko_teaser_conversation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_hash char(64) NOT NULL UNIQUE REFERENCES ask_miko_teaser_session(session_hash) ON DELETE CASCADE,
  course_profile_id text NOT NULL CHECK (course_profile_id = 'toefl_itp_level_1'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ask_miko_teaser_message (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES ask_miko_teaser_conversation(id) ON DELETE CASCADE,
  sequence_number integer NOT NULL CHECK (sequence_number > 0),
  message_role text NOT NULL CHECK (message_role IN ('visitor','ask_miko')),
  message_text text NOT NULL CHECK (length(message_text) BETWEEN 1 AND 6000),
  contract_version text NOT NULL,
  prompt_version text,
  provider_name text,
  model_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (conversation_id, sequence_number),
  CHECK (
    (message_role = 'ask_miko' AND prompt_version IS NOT NULL AND provider_name IS NOT NULL AND model_name IS NOT NULL)
    OR (message_role = 'visitor' AND prompt_version IS NULL AND provider_name IS NULL AND model_name IS NULL)
  )
);

CREATE INDEX ask_miko_teaser_message_order_idx
  ON ask_miko_teaser_message (conversation_id, sequence_number);
CREATE INDEX ask_miko_teaser_retention_idx
  ON ask_miko_teaser_session (retention_expires_at);
