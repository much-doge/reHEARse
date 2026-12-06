ALTER TABLE protefl_resource_invite
  ADD COLUMN assignment_details jsonb,
  ADD COLUMN encrypted_code text;

CREATE INDEX protefl_resource_invite_creator_idx
  ON protefl_resource_invite(created_by, created_at DESC);
