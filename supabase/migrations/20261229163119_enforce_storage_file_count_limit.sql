CREATE FUNCTION public.enforce_storage_file_count_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  user_folder pg_catalog.text;
  existing_count pg_catalog.bigint;
BEGIN
  IF NEW.bucket_id NOT IN ('user-files', 'vault-files') THEN
    RETURN NEW;
  END IF;

  user_folder := (storage.foldername(NEW.name))[1];
  IF user_folder IS NULL THEN
    RAISE EXCEPTION 'Storage object path must start with a user folder'
      USING ERRCODE = '42501';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(NEW.bucket_id),
    pg_catalog.hashtext(user_folder)
  );

  SELECT pg_catalog.count(*)
    INTO existing_count
    FROM storage.objects AS object_row
   WHERE object_row.bucket_id = NEW.bucket_id
     AND (storage.foldername(object_row.name))[1] = user_folder;

  IF existing_count >= 20 THEN
    RAISE EXCEPTION 'Storage limit of 20 objects per user and bucket reached'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.enforce_storage_file_count_limit()
  FROM PUBLIC, anon, authenticated;

CREATE TRIGGER enforce_storage_file_count_limit
BEFORE INSERT ON storage.objects
FOR EACH ROW
WHEN (NEW.bucket_id IN ('user-files', 'vault-files'))
EXECUTE FUNCTION public.enforce_storage_file_count_limit();
