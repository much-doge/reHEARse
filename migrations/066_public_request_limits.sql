CREATE TABLE public_request_event (
  action_name text NOT NULL,
  account_digest text,
  network_digest text,
  admitted_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX public_request_window ON public_request_event(action_name, admitted_at);

-- Serialize only admission, never password hashing or provider work.
CREATE FUNCTION admit_public_request_v1(kind text, account_key text, network_key text)
RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE
  total bigint;
  per_account bigint;
  per_network bigint;
BEGIN
  IF kind NOT IN ('login','register','teaser') THEN RETURN false; END IF;
  PERFORM pg_advisory_xact_lock(194, hashtext(kind));
  DELETE FROM public_request_event WHERE action_name = kind
    AND admitted_at <= clock_timestamp() - interval '5 minutes';
  SELECT count(*), count(*) FILTER (WHERE account_digest = account_key),
         count(*) FILTER (WHERE network_digest = network_key)
    INTO total, per_account, per_network
    FROM public_request_event WHERE action_name = kind;
  IF total >= (CASE WHEN kind = 'teaser' THEN 100 ELSE 600 END)
     OR per_account >= 6
     OR per_network >= (CASE WHEN kind = 'teaser' THEN 20 ELSE 150 END)
  THEN RETURN false; END IF;
  INSERT INTO public_request_event(action_name, account_digest, network_digest)
    VALUES (kind, account_key, network_key);
  RETURN true;
END;
$$;
