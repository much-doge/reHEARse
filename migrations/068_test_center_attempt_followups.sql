CREATE TABLE protefl_attempt_followup_event (
  id bigserial PRIMARY KEY,
  attempt_id uuid NOT NULL REFERENCES protefl_diagnostic_attempt(id) ON DELETE RESTRICT,
  staff_id uuid NOT NULL REFERENCES app_user(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (action IN ('wait', 'open', 'resolve')),
  reason text CHECK (reason IN ('awaiting_result', 'check_later', 'result_unavailable', 'reset_due', 'unfinished')),
  next_check_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((action = 'wait' AND reason IS NOT NULL AND reason IN ('awaiting_result','check_later') AND next_check_at IS NOT NULL)
      OR (action = 'resolve' AND reason IS NOT NULL AND reason IN ('result_unavailable','reset_due','unfinished') AND next_check_at IS NULL)
      OR (action = 'open' AND reason IS NULL AND next_check_at IS NULL))
);
CREATE INDEX protefl_attempt_followup_latest_idx
  ON protefl_attempt_followup_event(attempt_id, staff_id, id DESC);
CREATE TRIGGER protefl_attempt_followup_event_no_update
  BEFORE UPDATE OR DELETE ON protefl_attempt_followup_event
  FOR EACH ROW EXECUTE FUNCTION protefl_diagnostic_event_immutable();
COMMENT ON TABLE protefl_attempt_followup_event IS 'Append-only teacher/admin follow-up decisions for ProTEFL Test Center history; separate from assessment evidence.';
