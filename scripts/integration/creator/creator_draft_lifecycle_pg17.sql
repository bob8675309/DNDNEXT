-- RESEARCH ONLY, successor to the already-executed signed CDSTORE fixture.
-- No production migration or publication writer. Preserve v1's baseline script.
BEGIN;
DO $guard$
BEGIN
 IF current_database()<>'postgres'
 OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
 OR current_setting('dndnext.creator_fixture',true) IS DISTINCT FROM 'DISPOSABLE_CREATOR_DRAFT_LIFECYCLE_ONLY'
 OR to_regclass('creator_draft_research.revisions') IS NULL
 OR to_regprocedure('creator_draft_research.save_draft(uuid,integer,uuid,jsonb,integer)') IS NULL
 OR to_regclass('public.spells_catalog') IS NOT NULL
 OR to_regclass('public.items_catalog') IS NOT NULL
 OR to_regclass('public.characters') IS NOT NULL
 THEN RAISE EXCEPTION 'Requires the disposable creator store research fixture'; END IF;
END $guard$;

-- Replace access, not the historical implementation. No old route can bypass
-- archive, generation, structural validation, deletion or tombstone checks.
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA creator_draft_research FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.creator_draft_research_save_v1(uuid,integer,uuid,jsonb,integer),
 public.creator_draft_research_get_v1(uuid,integer),public.creator_draft_research_list_v1(text),
 public.creator_draft_research_history_v1(uuid) FROM PUBLIC,anon,authenticated,service_role;
ALTER TABLE creator_draft_research.drafts
 ADD COLUMN archived boolean NOT NULL DEFAULT false,
 ADD COLUMN generation integer NOT NULL DEFAULT 0 CHECK(generation BETWEEN 0 AND 1000000000),
 ADD COLUMN last_transition_id uuid,
 ADD COLUMN last_transition_head integer;
ALTER TABLE creator_draft_research.revisions ADD COLUMN saved_generation integer NOT NULL DEFAULT 0;
CREATE FUNCTION creator_draft_research.capture_generation()
RETURNS trigger LANGUAGE plpgsql SET search_path TO pg_catalog AS $$
BEGIN
 SELECT generation INTO STRICT NEW.saved_generation FROM creator_draft_research.drafts WHERE id=NEW.draft_id;
 RETURN NEW;
END $$;
CREATE TRIGGER revision_generation BEFORE INSERT ON creator_draft_research.revisions
FOR EACH ROW EXECUTE FUNCTION creator_draft_research.capture_generation();
-- Content-free, owner-scoped replay and identity retirement. No name, digest,
-- payload, source key or previous revision content is copied here.
CREATE TABLE creator_draft_research.purged_drafts(
 draft_id uuid PRIMARY KEY,owner_id uuid NOT NULL,request_id uuid NOT NULL,
 head_revision integer NOT NULL,generation integer NOT NULL,purged_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE creator_draft_research.purge_permits(
 draft_id uuid PRIMARY KEY,transaction_id bigint NOT NULL
);
-- Synthetic protected snapshot only, no publication endpoint or campaign ACL.
-- A foreign key independently refuses source removal for published drafts.
CREATE TABLE creator_draft_research.published_fixture(
 publication_id uuid PRIMARY KEY,draft_id uuid NOT NULL,revision integer NOT NULL,
 immutable_definition jsonb NOT NULL,
 FOREIGN KEY(draft_id,revision) REFERENCES creator_draft_research.revisions(draft_id,revision)
);
ALTER TABLE creator_draft_research.purged_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_draft_research.purge_permits ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_draft_research.published_fixture ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON creator_draft_research.purged_drafts,creator_draft_research.purge_permits,
 creator_draft_research.published_fixture FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION creator_draft_research.never_mutate()
RETURNS trigger LANGUAGE plpgsql SET search_path TO pg_catalog AS $$
BEGIN
 RAISE EXCEPTION 'Protected research record is immutable' USING ERRCODE='55000';
END $$;
CREATE TRIGGER published_fixture_row_guard BEFORE UPDATE OR DELETE ON creator_draft_research.published_fixture
FOR EACH ROW EXECUTE FUNCTION creator_draft_research.never_mutate();
CREATE TRIGGER published_fixture_truncate_guard BEFORE TRUNCATE ON creator_draft_research.published_fixture
FOR EACH STATEMENT EXECUTE FUNCTION creator_draft_research.never_mutate();
CREATE TRIGGER purged_drafts_row_guard BEFORE UPDATE OR DELETE ON creator_draft_research.purged_drafts
FOR EACH ROW EXECUTE FUNCTION creator_draft_research.never_mutate();
CREATE TRIGGER purged_drafts_truncate_guard BEFORE TRUNCATE ON creator_draft_research.purged_drafts
FOR EACH STATEMENT EXECUTE FUNCTION creator_draft_research.never_mutate();

-- Exception exists only while the guarded definer purge holds a private,
-- transaction-specific permit for this exact draft. No caller-controlled GUC.
CREATE OR REPLACE FUNCTION creator_draft_research.immutable_revision()
RETURNS trigger LANGUAGE plpgsql SET search_path TO pg_catalog AS $$
BEGIN
 IF TG_OP='DELETE' THEN
  IF EXISTS(SELECT 1 FROM creator_draft_research.purge_permits p
   WHERE p.draft_id=OLD.draft_id AND p.transaction_id=txid_current())
  THEN RETURN OLD; END IF;
 END IF;
 RAISE EXCEPTION 'Creator revision is immutable' USING ERRCODE='55000';
END $$;
CREATE FUNCTION creator_draft_research.guard_draft_deletion()
RETURNS trigger LANGUAGE plpgsql SET search_path TO pg_catalog AS $$
BEGIN
 IF TG_OP='DELETE' THEN
  IF EXISTS(SELECT 1 FROM creator_draft_research.purge_permits p
   WHERE p.draft_id=OLD.id AND p.transaction_id=txid_current())
  THEN RETURN OLD; END IF;
 END IF;
 RAISE EXCEPTION 'Draft deletion requires guarded purge' USING ERRCODE='55000';
END $$;
CREATE TRIGGER private_draft_delete_guard BEFORE DELETE ON creator_draft_research.drafts
FOR EACH ROW EXECUTE FUNCTION creator_draft_research.guard_draft_deletion();
CREATE TRIGGER private_draft_truncate_guard BEFORE TRUNCATE ON creator_draft_research.drafts
FOR EACH STATEMENT EXECUTE FUNCTION creator_draft_research.guard_draft_deletion();

-- Structural checks mirror the shared JS reader's explicit card shapes and
-- safely reject noncanonical direct RPC input. Not source or rule validation.
CREATE FUNCTION creator_draft_research.label_v2(p jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO pg_catalog AS $$
 SELECT CASE WHEN jsonb_typeof(p)='string' THEN
  char_length(p#>>'{}')<=300 AND
  char_length(p#>>'{}')+(SELECT count(*) FROM regexp_split_to_table(p#>>'{}','') AS ch WHERE ch<>'' AND ascii(ch)>65535)<=300
  AND btrim(p#>>'{}',U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')<>''
 ELSE false END
$$;
CREATE FUNCTION creator_draft_research.source_v2(p jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO pg_catalog AS $$
 SELECT CASE WHEN jsonb_typeof(p)='string' THEN
  (p#>>'{}'='custom' OR p#>>'{}' ~ '^[a-z0-9][a-z0-9-]*\|[A-Z0-9-]+$') AND char_length(p#>>'{}')<=240
 ELSE false END
$$;
CREATE FUNCTION creator_draft_research.index_v2(p jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO pg_catalog AS $$
 SELECT CASE WHEN jsonb_typeof(p)='number' THEN
  (p#>>'{}')::numeric BETWEEN 0 AND 9007199254740991 AND trunc((p#>>'{}')::numeric)=(p#>>'{}')::numeric
 ELSE false END
$$;
CREATE FUNCTION creator_draft_research.strings_v2(p jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO pg_catalog AS $$
 SELECT CASE WHEN jsonb_typeof(p)='array' THEN NOT EXISTS(SELECT 1 FROM jsonb_array_elements(p) e WHERE jsonb_typeof(e.value)<>'string') ELSE false END
$$;
CREATE FUNCTION creator_draft_research.string_map_v2(p jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO pg_catalog AS $$
 SELECT CASE WHEN jsonb_typeof(p)='object' THEN NOT EXISTS(SELECT 1 FROM jsonb_each(p) e WHERE jsonb_typeof(e.value)<>'string') ELSE false END
$$;
CREATE FUNCTION creator_draft_research.check_contract_v2(p jsonb)
RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path TO pg_catalog AS $$
DECLARE k text:=creator_draft_research.check_contract(p); d jsonb:=p->'draft'; b jsonb; h jsonb; key text; j jsonb; invalid boolean;
BEGIN
 IF NOT creator_draft_research.label_v2(d->'name') OR NOT creator_draft_research.source_v2(d->'sourceKey')
 OR (d?'review' AND NOT creator_draft_research.strings_v2(d->'review'))
 THEN RAISE EXCEPTION 'Invalid draft identity or review' USING ERRCODE='22023'; END IF;
 FOR b IN SELECT value FROM jsonb_array_elements(d->'blocks') LOOP
  IF NOT creator_draft_research.source_v2(b->'sourceKey') OR NOT creator_draft_research.label_v2(b->'operation')
   OR NOT creator_draft_research.label_v2(b->'when') THEN
   RAISE EXCEPTION 'Invalid draft card identity' USING ERRCODE='22023'; END IF;
  IF b->>'sourceKey'='custom' THEN
   IF b?|ARRAY['index','requires','path','field','start','end','topics'] THEN
    RAISE EXCEPTION 'Custom card cannot claim source link' USING ERRCODE='22023'; END IF;
   IF b?'previousSource' THEN
    h:=b->'previousSource';
    IF jsonb_typeof(h) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid source history' USING ERRCODE='22023'; END IF;
    IF NOT creator_draft_research.source_v2(h->0) OR h->>0='custom' OR
     (((jsonb_array_length(h)=3 AND creator_draft_research.index_v2(h->1) AND jsonb_typeof(h->2)='array')
       OR (jsonb_array_length(h)=2 AND jsonb_typeof(h->1)='object')) IS NOT TRUE)
    THEN RAISE EXCEPTION 'Invalid source history' USING ERRCODE='22023'; END IF;
   END IF;
  ELSE
   IF b?'previousSource' THEN RAISE EXCEPTION 'Active source cannot carry historical source' USING ERRCODE='22023'; END IF;
   IF b?'index' THEN
    IF NOT creator_draft_research.index_v2(b->'index') OR jsonb_typeof(b->'requires') IS DISTINCT FROM 'array'
     OR NOT (coalesce(b->'path'='null'::jsonb,false) OR creator_draft_research.label_v2(b->'path'))
     OR b?|ARRAY['field','start','end','topics']
    THEN RAISE EXCEPTION 'Invalid indexed source card' USING ERRCODE='22023'; END IF;
    FOR j IN SELECT value FROM jsonb_array_elements(b->'requires') LOOP
     IF NOT creator_draft_research.index_v2(j) THEN RAISE EXCEPTION 'Invalid source dependency' USING ERRCODE='22023'; END IF;
     IF (j#>>'{}')::numeric >= (b->>'index')::numeric THEN RAISE EXCEPTION 'Invalid source dependency' USING ERRCODE='22023'; END IF;
    END LOOP;
   ELSE
    IF NOT creator_draft_research.label_v2(b->'field') OR NOT creator_draft_research.index_v2(b->'start')
     OR NOT creator_draft_research.index_v2(b->'end') OR NOT creator_draft_research.strings_v2(b->'topics')
     OR b?|ARRAY['requires','path']
    THEN RAISE EXCEPTION 'Invalid clause source card' USING ERRCODE='22023'; END IF;
    IF (b->>'end')::numeric < (b->>'start')::numeric THEN RAISE EXCEPTION 'Invalid source span' USING ERRCODE='22023'; END IF;
   END IF;
  END IF;
  FOREACH key IN ARRAY ARRAY['assignment','terms','links'] LOOP
   IF b?key AND NOT creator_draft_research.string_map_v2(b->key) THEN
    RAISE EXCEPTION 'Invalid draft card mapping' USING ERRCODE='22023'; END IF;
  END LOOP;
  IF b?'extraCosts' THEN
   IF jsonb_typeof(b->'extraCosts') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid additional costs' USING ERRCODE='22023'; END IF;
   IF jsonb_array_length(b->'extraCosts')>100 OR EXISTS(SELECT 1 FROM jsonb_array_elements(b->'extraCosts') e WHERE NOT creator_draft_research.string_map_v2(e.value))
   THEN RAISE EXCEPTION 'Invalid additional costs' USING ERRCODE='22023'; END IF;
  END IF;
 END LOOP;
 WITH RECURSIVE walk(v,depth) AS (
  SELECT p,0 UNION ALL
  SELECT child.v,w.depth+1 FROM walk w CROSS JOIN LATERAL(
   SELECT e.value v FROM jsonb_each(CASE WHEN jsonb_typeof(w.v)='object' THEN w.v ELSE '{}'::jsonb END) e
   UNION ALL SELECT e.value FROM jsonb_array_elements(CASE WHEN jsonb_typeof(w.v)='array' THEN w.v ELSE '[]'::jsonb END) e
  ) child WHERE w.depth<=40
 )
 SELECT EXISTS(SELECT 1 FROM walk WHERE CASE WHEN jsonb_typeof(v)='array' THEN jsonb_array_length(v)>1000
 WHEN jsonb_typeof(v)='object' THEN (SELECT count(*) FROM jsonb_object_keys(v))>1000 ELSE false END) INTO invalid;
 IF invalid THEN RAISE EXCEPTION 'Too many entries in draft field' USING ERRCODE='22023'; END IF;
 RETURN k;
END $$;
CREATE FUNCTION creator_draft_research.valid_contract_v2(p jsonb,k text)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path TO pg_catalog AS $$
BEGIN
 RETURN creator_draft_research.check_contract_v2(p)=k;
EXCEPTION WHEN data_exception THEN RETURN false;
END $$;

-- Every lifecycle write takes account then globally scoped draft lock;
-- save reuses the original account lock and rechecks the session afterwards.
CREATE FUNCTION creator_draft_research.lock_draft_v2(a uuid,p_id uuid)
RETURNS void LANGUAGE plpgsql SET search_path TO pg_catalog AS $$
BEGIN
 IF p_id IS NULL THEN RAISE EXCEPTION 'Invalid draft ID' USING ERRCODE='22023'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('dndnext-creator-research:'||a::text,0));
 PERFORM pg_advisory_xact_lock(hashtextextended('dndnext-creator-draft-id:'||p_id::text,0));
 IF creator_draft_research.actor() IS DISTINCT FROM a THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
END $$;
CREATE FUNCTION creator_draft_research.meta_v2(d creator_draft_research.drafts)
RETURNS jsonb LANGUAGE sql STABLE SET search_path TO pg_catalog AS $$
 SELECT jsonb_build_object('draft_id',d.id,'kind',d.kind,'head_revision',d.head_revision,
  'generation',d.generation,'archived',d.archived,'updated_at',d.updated_at)
$$;
CREATE FUNCTION creator_draft_research.save_v2(p_draft_id uuid,p_expected_revision integer,p_generation integer,p_request_id uuid,p_contract jsonb,p_restore_revision integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_research.actor(); d creator_draft_research.drafts; out_receipt jsonb;
BEGIN
 IF p_generation IS NULL OR p_generation NOT BETWEEN 0 AND 1000000000 THEN RAISE EXCEPTION 'Invalid generation' USING ERRCODE='22023'; END IF;
 PERFORM creator_draft_research.lock_draft_v2(a,p_draft_id);
 IF EXISTS(SELECT 1 FROM creator_draft_research.purged_drafts WHERE draft_id=p_draft_id) THEN
  RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO d FROM creator_draft_research.drafts WHERE id=p_draft_id AND owner_id=a FOR UPDATE;
 IF FOUND THEN
  IF d.archived OR d.generation<>p_generation THEN RAISE EXCEPTION 'Draft lifecycle conflict' USING ERRCODE='40001'; END IF;
  IF EXISTS(SELECT 1 FROM creator_draft_research.revisions WHERE draft_id=d.id AND request_id=p_request_id AND saved_generation<>p_generation)
  THEN RAISE EXCEPTION 'Save request belongs to a previous lifecycle' USING ERRCODE='40001'; END IF;
 ELSE
  IF p_generation<>0 THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
 END IF;
 PERFORM creator_draft_research.check_contract_v2(p_contract);
 out_receipt:=creator_draft_research.save_draft(p_draft_id,p_expected_revision,p_request_id,p_contract,p_restore_revision);
 SELECT * INTO STRICT d FROM creator_draft_research.drafts WHERE id=p_draft_id AND owner_id=a;
 RETURN creator_draft_research.meta_v2(d)||jsonb_build_object('revision',(out_receipt->>'revision')::integer,'quarantined',false,'receipt',out_receipt);
END $$;
CREATE FUNCTION creator_draft_research.get_v2(p_draft_id uuid,p_revision integer)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_research.actor(); d creator_draft_research.drafts;r creator_draft_research.revisions; valid boolean;
BEGIN
 SELECT * INTO d FROM creator_draft_research.drafts WHERE id=p_draft_id AND owner_id=a;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT * INTO r FROM creator_draft_research.revisions WHERE draft_id=d.id AND revision=coalesce(p_revision,d.head_revision);
 IF NOT FOUND THEN RETURN NULL; END IF;
 valid:=creator_draft_research.valid_contract_v2(r.contract,d.kind);
 RETURN creator_draft_research.meta_v2(d)||jsonb_build_object('revision',r.revision,'quarantined',NOT valid,
  'receipt',CASE WHEN valid THEN creator_draft_research.receipt(d,r,false) ELSE NULL END);
END $$;
CREATE FUNCTION creator_draft_research.list_v2(p_kind text,p_archived boolean)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_research.actor(); out_rows jsonb;
BEGIN
 IF p_kind IS NOT NULL AND p_kind NOT IN ('spell','item','potion') THEN RAISE EXCEPTION 'Invalid kind filter' USING ERRCODE='22023'; END IF;
 SELECT coalesce(jsonb_agg(creator_draft_research.meta_v2(d)||jsonb_build_object('quarantined',NOT v.ok,
 'name',CASE WHEN v.ok THEN r.contract->'draft'->>'name' ELSE 'Quarantined draft' END)
 ORDER BY d.updated_at DESC,d.id),'[]'::jsonb) INTO out_rows
 FROM creator_draft_research.drafts d JOIN creator_draft_research.revisions r ON r.draft_id=d.id AND r.revision=d.head_revision
 CROSS JOIN LATERAL(SELECT creator_draft_research.valid_contract_v2(r.contract,d.kind) ok) v
 WHERE d.owner_id=a AND (p_kind IS NULL OR d.kind=p_kind) AND (p_archived IS NULL OR d.archived=p_archived);
 RETURN out_rows;
END $$;
CREATE FUNCTION creator_draft_research.history_v2(p_draft_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_research.history(p_draft_id)
$$;
CREATE FUNCTION creator_draft_research.archive_v2(p_draft_id uuid,p_expected_revision integer,p_generation integer,p_request_id uuid,p_archived boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_research.actor(); d creator_draft_research.drafts;
BEGIN
 IF p_expected_revision IS NULL OR p_expected_revision NOT BETWEEN 1 AND 100 OR p_generation IS NULL
 OR p_generation NOT BETWEEN 0 AND 1000000000 OR p_request_id IS NULL OR p_archived IS NULL
 THEN RAISE EXCEPTION 'Invalid lifecycle request' USING ERRCODE='22023'; END IF;
 PERFORM creator_draft_research.lock_draft_v2(a,p_draft_id);
 SELECT * INTO d FROM creator_draft_research.drafts WHERE id=p_draft_id AND owner_id=a FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
 IF d.last_transition_id=p_request_id THEN
  IF d.archived IS DISTINCT FROM p_archived OR d.generation<>p_generation+1
   OR d.last_transition_head<>p_expected_revision OR d.head_revision<>p_expected_revision
  THEN RAISE EXCEPTION 'Lifecycle request conflict' USING ERRCODE='40001'; END IF;
  RETURN creator_draft_research.meta_v2(d)||jsonb_build_object('request_id',p_request_id,'replayed',true);
 END IF;
 IF d.generation<>p_generation OR d.head_revision<>p_expected_revision OR d.archived=p_archived OR d.generation>=1000000000
 THEN RAISE EXCEPTION 'Draft lifecycle conflict' USING ERRCODE='40001'; END IF;
 UPDATE creator_draft_research.drafts SET archived=p_archived,generation=generation+1,
 last_transition_id=p_request_id,last_transition_head=head_revision,updated_at=clock_timestamp()
 WHERE id=d.id AND owner_id=a RETURNING * INTO d;
 RETURN creator_draft_research.meta_v2(d)||jsonb_build_object('request_id',p_request_id,'replayed',false);
END $$;
CREATE FUNCTION creator_draft_research.purge_v2(p_draft_id uuid,p_expected_revision integer,p_generation integer,p_request_id uuid,p_confirm boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_research.actor(); d creator_draft_research.drafts; t creator_draft_research.purged_drafts; replay boolean:=false;
BEGIN
 IF p_confirm IS DISTINCT FROM true OR p_request_id IS NULL OR p_expected_revision IS NULL
 OR p_expected_revision NOT BETWEEN 1 AND 100 OR p_generation IS NULL OR p_generation NOT BETWEEN 1 AND 1000000000
 THEN RAISE EXCEPTION 'Explicit permanent removal confirmation required' USING ERRCODE='22023'; END IF;
 PERFORM creator_draft_research.lock_draft_v2(a,p_draft_id);
 SELECT * INTO t FROM creator_draft_research.purged_drafts WHERE draft_id=p_draft_id;
 IF FOUND THEN
  IF t.owner_id<>a THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
  IF t.request_id<>p_request_id OR t.head_revision<>p_expected_revision OR t.generation<>p_generation
  THEN RAISE EXCEPTION 'Purge request conflict' USING ERRCODE='40001'; END IF;
  replay:=true;
 ELSE
  SELECT * INTO d FROM creator_draft_research.drafts WHERE id=p_draft_id AND owner_id=a FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
  IF NOT d.archived OR d.generation<>p_generation OR d.head_revision<>p_expected_revision
  THEN RAISE EXCEPTION 'Archive and reload before permanent removal' USING ERRCODE='40001'; END IF;
  IF EXISTS(SELECT 1 FROM creator_draft_research.published_fixture WHERE draft_id=d.id)
  THEN RAISE EXCEPTION 'Protected published source cannot be purged' USING ERRCODE='55000'; END IF;
  INSERT INTO creator_draft_research.purge_permits VALUES(d.id,txid_current());
  INSERT INTO creator_draft_research.purged_drafts(draft_id,owner_id,request_id,head_revision,generation)
  VALUES(d.id,a,p_request_id,d.head_revision,d.generation) RETURNING * INTO t;
  DELETE FROM creator_draft_research.revisions WHERE draft_id=d.id;
  DELETE FROM creator_draft_research.drafts WHERE id=d.id AND owner_id=a;
  DELETE FROM creator_draft_research.purge_permits WHERE draft_id=d.id AND transaction_id=txid_current();
 END IF;
 RETURN jsonb_build_object('draft_id',t.draft_id,'request_id',t.request_id,'head_revision',t.head_revision,
 'generation',t.generation,'purged_at',t.purged_at,'purged',true,'replayed',replay);
END $$;

CREATE FUNCTION public.creator_draft_research_save_v2(p_draft_id uuid,p_expected_revision integer,p_generation integer,p_request_id uuid,p_contract jsonb,p_restore_revision integer)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_research.save_v2(p_draft_id,p_expected_revision,p_generation,p_request_id,p_contract,p_restore_revision)
$$;
CREATE FUNCTION public.creator_draft_research_get_v2(p_draft_id uuid,p_revision integer)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_research.get_v2(p_draft_id,p_revision)
$$;
CREATE FUNCTION public.creator_draft_research_list_v2(p_kind text,p_archived boolean)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_research.list_v2(p_kind,p_archived)
$$;
CREATE FUNCTION public.creator_draft_research_history_v2(p_draft_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_research.history_v2(p_draft_id)
$$;
CREATE FUNCTION public.creator_draft_research_archive_v2(p_draft_id uuid,p_expected_revision integer,p_generation integer,p_request_id uuid,p_archived boolean)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_research.archive_v2(p_draft_id,p_expected_revision,p_generation,p_request_id,p_archived)
$$;
CREATE FUNCTION public.creator_draft_research_purge_v2(p_draft_id uuid,p_expected_revision integer,p_generation integer,p_request_id uuid,p_confirm boolean)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_research.purge_v2(p_draft_id,p_expected_revision,p_generation,p_request_id,p_confirm)
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA creator_draft_research FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION creator_draft_research.save_v2(uuid,integer,integer,uuid,jsonb,integer),
 creator_draft_research.get_v2(uuid,integer),creator_draft_research.list_v2(text,boolean),
 creator_draft_research.history_v2(uuid),creator_draft_research.archive_v2(uuid,integer,integer,uuid,boolean),
 creator_draft_research.purge_v2(uuid,integer,integer,uuid,boolean) TO authenticated;
REVOKE ALL ON FUNCTION public.creator_draft_research_save_v2(uuid,integer,integer,uuid,jsonb,integer),
 public.creator_draft_research_get_v2(uuid,integer),public.creator_draft_research_list_v2(text,boolean),
 public.creator_draft_research_history_v2(uuid),public.creator_draft_research_archive_v2(uuid,integer,integer,uuid,boolean),
 public.creator_draft_research_purge_v2(uuid,integer,integer,uuid,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.creator_draft_research_save_v2(uuid,integer,integer,uuid,jsonb,integer),
 public.creator_draft_research_get_v2(uuid,integer),public.creator_draft_research_list_v2(text,boolean),
 public.creator_draft_research_history_v2(uuid),public.creator_draft_research_archive_v2(uuid,integer,integer,uuid,boolean),
 public.creator_draft_research_purge_v2(uuid,integer,integer,uuid,boolean) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
