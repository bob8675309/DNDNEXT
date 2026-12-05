-- Disposable research overlay only. It preserves the source-original
-- get_character_progression_v1 signature and body, replacing only its
-- sign-in-only gate with the existing progression-manager gate.
-- Never apply to a hosted or production database.
DO $candidate$
DECLARE
  v_definition text;
  v_old text := $old$  if auth.uid() is null and not private.current_user_is_admin() then
    raise exception 'Sign in is required to view character progression.' using errcode = '42501';
  end if;$old$;
  v_new text := $new$  if auth.uid() is null or private.can_manage_character_progression_v1(p_character_id) is not true then
    raise exception 'You do not have permission to view character progression.' using errcode = '42501';
  end if;$new$;
  v_expected_definition_md5 text := current_setting('c33.progression_reader_original_definition_md5', true);
BEGIN
  IF current_database() <> 'postgres'
     OR current_setting('server_version_num')::integer NOT BETWEEN 170000 AND 179999
     OR to_regprocedure('public.get_character_progression_v1(uuid)') IS NULL
     OR to_regprocedure('private.can_manage_character_progression_v1(uuid)') IS NULL
  THEN
    RAISE EXCEPTION 'Refusing progression reader candidate outside the disposable PG17 fixture';
  END IF;

  v_definition := pg_get_functiondef('public.get_character_progression_v1(uuid)'::regprocedure);
  IF v_expected_definition_md5 IS NULL OR md5(v_definition) <> v_expected_definition_md5 THEN
    RAISE EXCEPTION 'Original progression reader definition fingerprint changed; refusing guard candidate';
  END IF;
  IF position(v_old IN v_definition) = 0
     OR position(v_old IN substring(v_definition FROM position(v_old IN v_definition) + length(v_old))) > 0
  THEN
    RAISE EXCEPTION 'Expected exactly one source-original sign-in guard; refusing source drift';
  END IF;

  EXECUTE replace(v_definition, v_old, v_new);
END;
$candidate$;
