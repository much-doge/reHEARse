CREATE TABLE learning_station_guided (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  learner_id uuid NOT NULL REFERENCES app_user(id) ON DELETE RESTRICT,
  request_id uuid NOT NULL,
  version text NOT NULL CHECK (version = 'guided-dog.v1'),
  step smallint NOT NULL CHECK (step BETWEEN 0 AND 2),
  picked smallint[] NOT NULL CHECK (cardinality(picked) BETWEEN 1 AND 4 AND picked <@ ARRAY[0,1,2,3]::smallint[]),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (learner_id, request_id)
);
CREATE INDEX learning_station_guided_history ON learning_station_guided (learner_id, id DESC);
CREATE TRIGGER learning_station_guided_no_update BEFORE UPDATE OR DELETE ON learning_station_guided
  FOR EACH ROW EXECUTE FUNCTION learning_station_evidence_immutable();
