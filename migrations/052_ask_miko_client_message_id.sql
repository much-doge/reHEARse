ALTER TABLE ask_miko_conversation_message
  ADD COLUMN client_message_id uuid;

CREATE UNIQUE INDEX ask_miko_conversation_client_message_unique
  ON ask_miko_conversation_message (conversation_id,message_role,client_message_id)
  WHERE client_message_id IS NOT NULL;
