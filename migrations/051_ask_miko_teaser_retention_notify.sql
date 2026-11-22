CREATE FUNCTION notify_ask_miko_teaser_retention_schedule()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM pg_notify('ask_miko_teaser_retention_schedule', '');
  RETURN NEW;
END;
$$;

CREATE TRIGGER ask_miko_teaser_retention_schedule_change
AFTER INSERT OR UPDATE OF retention_expires_at ON ask_miko_teaser_session
FOR EACH ROW
EXECUTE FUNCTION notify_ask_miko_teaser_retention_schedule();
