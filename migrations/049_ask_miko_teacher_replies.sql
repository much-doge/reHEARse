ALTER TABLE ask_miko_question_conversation
  ADD COLUMN last_learner_read_at timestamptz;

ALTER TABLE ask_miko_conversation_message
  ADD COLUMN teacher_actor_id uuid REFERENCES app_user(id) ON DELETE RESTRICT,
  ADD CONSTRAINT ask_miko_teacher_actor_role_check CHECK (
    (message_role = 'teacher' AND teacher_actor_id IS NOT NULL)
    OR (message_role <> 'teacher' AND teacher_actor_id IS NULL)
  );
