CREATE TABLE learning_station_assignment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL REFERENCES app_user(id),
  assigned_by uuid NOT NULL REFERENCES app_user(id),
  assigned_at timestamptz NOT NULL DEFAULT now(),
  revoked_by uuid REFERENCES app_user(id),
  revoked_at timestamptz,
  CHECK ((revoked_at IS NULL) = (revoked_by IS NULL))
);
CREATE UNIQUE INDEX learning_station_active ON learning_station_assignment(learner_id)
  WHERE revoked_at IS NULL;
