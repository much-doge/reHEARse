ALTER TABLE ask_miko_teaser_session
  DROP CONSTRAINT ask_miko_teaser_session_exchange_count_check;

ALTER TABLE ask_miko_teaser_session
  ADD CONSTRAINT ask_miko_teaser_session_exchange_count_check
  CHECK (exchange_count BETWEEN 0 AND 10);
