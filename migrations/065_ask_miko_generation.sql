CREATE TABLE ask_miko_generation (
  message_id uuid PRIMARY KEY,
  visitor_id uuid REFERENCES ask_miko_teaser_message(id) ON DELETE CASCADE,
  learner_id uuid REFERENCES ask_miko_conversation_message(id) ON DELETE CASCADE,
  tries integer NOT NULL DEFAULT 0 CHECK (tries BETWEEN 0 AND 2),
  available_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(visitor_id, learner_id)=1 AND message_id=coalesce(visitor_id,learner_id))
);
CREATE INDEX ask_miko_generation_due ON ask_miko_generation(available_at);
