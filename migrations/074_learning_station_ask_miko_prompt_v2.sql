ALTER TABLE learning_station_ask_miko_message
  DROP CONSTRAINT learning_station_ask_miko_message_check;

ALTER TABLE learning_station_ask_miko_message
  ADD CONSTRAINT learning_station_ask_miko_message_prompt_contract_check
  CHECK (
    (message_role = 'learner' AND prompt_version IS NULL AND provider_name IS NULL AND model_name IS NULL)
    OR (message_role = 'ask_miko'
        AND prompt_version IN ('ask-miko-learning-station.2027-01-02.v1', 'ask-miko-learning-station.2027-01-03.v2')
        AND provider_name = 'openai'
        AND model_name IS NOT NULL)
  );

COMMENT ON CONSTRAINT learning_station_ask_miko_message_prompt_contract_check
  ON learning_station_ask_miko_message IS 'Accepts historical v1 and current v2 Learning Station Ask Miko replies.';
