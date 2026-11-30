-- LFL-170 / D072: the original resource remains the assignment/catalogue
-- identity. Legacy resource rows remain addressable by existing assignments.
CREATE TABLE protefl_diagnostic_revision (
  resource_id uuid NOT NULL REFERENCES protefl_resource(id),
  version integer NOT NULL CHECK (version > 0),
  code text NOT NULL UNIQUE,
  PRIMARY KEY (resource_id, version)
);
CREATE TRIGGER protefl_diagnostic_revision_append_only
  BEFORE UPDATE OR DELETE ON protefl_diagnostic_revision
  FOR EACH ROW EXECUTE FUNCTION protefl_diagnostic_event_immutable();

CREATE TABLE protefl_diagnostic_publication (
  resource_id uuid PRIMARY KEY REFERENCES protefl_resource(id),
  current_version integer NOT NULL,
  recovered_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (resource_id, current_version) REFERENCES protefl_diagnostic_revision(resource_id, version)
);

CREATE TABLE protefl_diagnostic_legacy_resource (
  legacy_resource_id uuid PRIMARY KEY REFERENCES protefl_resource(id),
  resource_id uuid NOT NULL REFERENCES protefl_diagnostic_publication(resource_id),
  CHECK (legacy_resource_id <> resource_id)
);

DO $$
DECLARE
  original_id uuid;
  reviewed_id uuid;
  corrected_id uuid;
BEGIN
  SELECT id INTO STRICT original_id FROM protefl_resource
    WHERE code='toefl-exercise-package-2' AND version=1 AND kind='diagnostic_package';
  SELECT id INTO STRICT reviewed_id FROM protefl_resource
    WHERE code='toefl-exercise-package-2-reviewed' AND version=2 AND kind='diagnostic_package';
  SELECT id INTO STRICT corrected_id FROM protefl_resource
    WHERE code='toefl-exercise-package-2-v3' AND version=3 AND kind='diagnostic_package';

  INSERT INTO protefl_diagnostic_revision (resource_id, version, code)
    VALUES (original_id, 1, 'toefl-exercise-package-2'),
           (original_id, 2, 'toefl-exercise-package-2-reviewed'),
           (original_id, 3, 'toefl-exercise-package-2-v3');
  INSERT INTO protefl_diagnostic_publication (resource_id, current_version) VALUES (original_id, 3);
  INSERT INTO protefl_diagnostic_legacy_resource (legacy_resource_id, resource_id)
    VALUES (reviewed_id, original_id), (corrected_id, original_id);

  UPDATE protefl_resource SET status='hidden', updated_at=now() WHERE id IN (reviewed_id, corrected_id);
  UPDATE protefl_resource SET status='published', published_at=COALESCE(published_at,now()), updated_at=now()
    WHERE id=original_id;
END;
$$;

-- Read only for already assigned delivery. Never use effective status to
-- issue/claim a legacy invite or list legacy rows as published catalog entries.
CREATE VIEW protefl_resource_delivery AS
SELECT r.id, r.code, COALESCE(identity.code,r.code) AS identity_code,
       COALESCE(rev.code,r.code) AS revision_code,
       COALESCE(rev.version,r.version) AS version, r.kind, r.title,
       COALESCE(identity.status,r.status) AS status, r.listening_form_id, r.created_at,
       p.resource_id AS revision_identity_id
  FROM protefl_resource r
  LEFT JOIN protefl_diagnostic_legacy_resource legacy ON legacy.legacy_resource_id=r.id
  LEFT JOIN protefl_diagnostic_publication p ON p.resource_id=COALESCE(legacy.resource_id,r.id)
  LEFT JOIN protefl_resource identity ON identity.id=p.resource_id
  LEFT JOIN protefl_diagnostic_revision rev ON rev.resource_id=p.resource_id AND rev.version=p.current_version;

-- Existing attempt (resource_id, package_version) is the immutable reference.
-- A known lineage with an unknown pin fails closed instead of using a current code.
CREATE FUNCTION protefl_diagnostic_attempt_code(assigned_resource_id uuid, pinned_version integer)
RETURNS text LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN r.revision_identity_id IS NULL THEN r.code ELSE rev.code END
    FROM protefl_resource_delivery r
    LEFT JOIN protefl_diagnostic_revision rev
      ON rev.resource_id=r.revision_identity_id AND rev.version=pinned_version
   WHERE r.id=assigned_resource_id
$$;
