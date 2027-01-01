-- ADDITIVE SQL CANDIDATE ONLY. Do not apply to any hosted database without
-- explicit migration authorization and review of actual role/schema contracts.
-- Rehearse in disposable PG17/Auth/PostgREST, with the feature OFF by default.
-- Original research SQL is retained verbatim in scripts/integration/creator.
BEGIN;
DO $guard$
BEGIN
 IF current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
 OR current_setting('dndnext.creator_candidate_install',true) IS DISTINCT FROM 'INSTALL_PRIVATE_CREATOR_DRAFTS_DISABLED'
 OR to_regclass('auth.users') IS NULL OR to_regclass('auth.sessions') IS NULL
 OR to_regprocedure('auth.uid()') IS NULL OR to_regprocedure('auth.jwt()') IS NULL
 OR EXISTS(SELECT 1 FROM pg_namespace WHERE nspname='creator_draft_private')
 OR EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='public' AND p.proname IN ('dndnext_creator_draft_save_v1','dndnext_creator_draft_get_v1',
   'dndnext_creator_draft_list_v1','dndnext_creator_draft_history_v1','dndnext_creator_draft_archive_v1','dndnext_creator_draft_purge_v1'))
 THEN RAISE EXCEPTION 'Creator candidate prerequisite or collision; stop without changing database'; END IF;
 -- The signed actor relies upon these platform-owned fields, not editable metadata.
 IF (SELECT count(*) FROM information_schema.columns WHERE table_schema='auth' AND table_name='users'
     AND column_name IN ('id','is_anonymous','banned_until','deleted_at'))<>4
 OR (SELECT count(*) FROM information_schema.columns WHERE table_schema='auth' AND table_name='sessions'
     AND column_name IN ('id','user_id','not_after'))<>3
 THEN RAISE EXCEPTION 'Creator candidate Auth contract differs'; END IF;
END $guard$;
CREATE SCHEMA creator_draft_private;
REVOKE ALL ON SCHEMA creator_draft_private FROM PUBLIC,anon,authenticated,service_role;
GRANT USAGE ON SCHEMA creator_draft_private TO authenticated;
CREATE TABLE creator_draft_private.drafts(
 id uuid PRIMARY KEY,
 owner_id uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('spell','item','potion')),
 head_revision integer NOT NULL CHECK(head_revision BETWEEN 0 AND 100),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 archived boolean NOT NULL DEFAULT false,
 generation integer NOT NULL DEFAULT 0 CHECK(generation BETWEEN 0 AND 1000000000),
 last_transition_id uuid,
 last_transition_head integer
);
CREATE INDEX creator_draft_owner_idx ON creator_draft_private.drafts(owner_id,updated_at DESC,id);
CREATE TABLE creator_draft_private.revisions(
 draft_id uuid NOT NULL REFERENCES creator_draft_private.drafts(id),
 revision integer NOT NULL CHECK(revision BETWEEN 1 AND 100),
 base_revision integer NOT NULL CHECK(base_revision=revision-1),
 request_id uuid NOT NULL,
 restored_from integer CHECK(restored_from>0 AND restored_from<=base_revision),
 contract jsonb NOT NULL,
 content_digest text NOT NULL CHECK(content_digest ~ '^[0-9a-f]{64}$'),
 stored_bytes integer NOT NULL CHECK(stored_bytes BETWEEN 1 AND 262144),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 saved_generation integer NOT NULL DEFAULT 0 CHECK(saved_generation BETWEEN 0 AND 1000000000),
 PRIMARY KEY(draft_id,revision),
 UNIQUE(draft_id,request_id),
 FOREIGN KEY(draft_id,restored_from) REFERENCES creator_draft_private.revisions(draft_id,revision)
);
ALTER TABLE creator_draft_private.drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_draft_private.revisions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON creator_draft_private.drafts,creator_draft_private.revisions FROM PUBLIC,anon,authenticated,service_role;

-- Deliberate, server-owned, default-OFF kill switch. No client setter.
CREATE TABLE creator_draft_private.settings(
 singleton boolean PRIMARY KEY CHECK(singleton),
 enabled boolean NOT NULL DEFAULT false
);
INSERT INTO creator_draft_private.settings(singleton) VALUES(true);
ALTER TABLE creator_draft_private.settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON creator_draft_private.settings FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION creator_draft_private.capture_generation()
RETURNS trigger LANGUAGE plpgsql SET search_path TO pg_catalog AS $$
BEGIN
 SELECT generation INTO STRICT NEW.saved_generation FROM creator_draft_private.drafts WHERE id=NEW.draft_id;
 RETURN NEW;
END $$;
CREATE TRIGGER revision_generation BEFORE INSERT ON creator_draft_private.revisions
FOR EACH ROW EXECUTE FUNCTION creator_draft_private.capture_generation();
-- Content-free, owner-scoped replay and identity retirement. No name, digest,
-- payload, source key or previous revision content is copied here.
CREATE TABLE creator_draft_private.purged_drafts(
 draft_id uuid PRIMARY KEY,owner_id uuid NOT NULL,request_id uuid NOT NULL,
 head_revision integer NOT NULL CHECK(head_revision BETWEEN 1 AND 100),
 generation integer NOT NULL CHECK(generation BETWEEN 1 AND 1000000000),purged_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX creator_retired_owner_idx ON creator_draft_private.purged_drafts(owner_id);
CREATE TABLE creator_draft_private.purge_permits(
 draft_id uuid PRIMARY KEY,transaction_id bigint NOT NULL
);
-- Private reference-only hold, not a published definition or permission. Future
-- separately approved publication must insert the hold atomically with publication.
-- A foreign key independently refuses deletion of a held source revision.
CREATE TABLE creator_draft_private.publication_holds(
 publication_id uuid PRIMARY KEY,draft_id uuid NOT NULL,revision integer NOT NULL,
 FOREIGN KEY(draft_id,revision) REFERENCES creator_draft_private.revisions(draft_id,revision)
);
ALTER TABLE creator_draft_private.purged_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_draft_private.purge_permits ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_draft_private.publication_holds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON creator_draft_private.purged_drafts,creator_draft_private.purge_permits,
 creator_draft_private.publication_holds FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION creator_draft_private.never_mutate()
RETURNS trigger LANGUAGE plpgsql SET search_path TO pg_catalog AS $$
BEGIN
 RAISE EXCEPTION 'Protected creator record is immutable' USING ERRCODE='55000';
END $$;
CREATE TRIGGER publication_holds_row_guard BEFORE UPDATE OR DELETE ON creator_draft_private.publication_holds
FOR EACH ROW EXECUTE FUNCTION creator_draft_private.never_mutate();
CREATE TRIGGER publication_holds_truncate_guard BEFORE TRUNCATE ON creator_draft_private.publication_holds
FOR EACH STATEMENT EXECUTE FUNCTION creator_draft_private.never_mutate();
CREATE TRIGGER purged_drafts_row_guard BEFORE UPDATE OR DELETE ON creator_draft_private.purged_drafts
FOR EACH ROW EXECUTE FUNCTION creator_draft_private.never_mutate();
CREATE TRIGGER purged_drafts_truncate_guard BEFORE TRUNCATE ON creator_draft_private.purged_drafts
FOR EACH STATEMENT EXECUTE FUNCTION creator_draft_private.never_mutate();

-- Exception exists only while the guarded definer purge holds a private,
-- transaction-specific permit for this exact draft. No caller-controlled GUC.
CREATE FUNCTION creator_draft_private.immutable_revision()
RETURNS trigger LANGUAGE plpgsql SET search_path TO pg_catalog AS $$
BEGIN
 IF TG_OP='DELETE' THEN
  IF EXISTS(SELECT 1 FROM creator_draft_private.purge_permits p
   WHERE p.draft_id=OLD.draft_id AND p.transaction_id=txid_current())
  THEN RETURN OLD; END IF;
 END IF;
 RAISE EXCEPTION 'Creator revision is immutable' USING ERRCODE='55000';
END $$;
CREATE TRIGGER creator_revision_row_guard BEFORE UPDATE OR DELETE ON creator_draft_private.revisions
FOR EACH ROW EXECUTE FUNCTION creator_draft_private.immutable_revision();
CREATE TRIGGER creator_revision_truncate_guard BEFORE TRUNCATE ON creator_draft_private.revisions
FOR EACH STATEMENT EXECUTE FUNCTION creator_draft_private.immutable_revision();

CREATE FUNCTION creator_draft_private.guard_draft_deletion()
RETURNS trigger LANGUAGE plpgsql SET search_path TO pg_catalog AS $$
BEGIN
 IF TG_OP='DELETE' THEN
  IF EXISTS(SELECT 1 FROM creator_draft_private.purge_permits p
   WHERE p.draft_id=OLD.id AND p.transaction_id=txid_current())
  THEN RETURN OLD; END IF;
 END IF;
 RAISE EXCEPTION 'Draft deletion requires guarded purge' USING ERRCODE='55000';
END $$;
CREATE TRIGGER private_draft_delete_guard BEFORE DELETE ON creator_draft_private.drafts
FOR EACH ROW EXECUTE FUNCTION creator_draft_private.guard_draft_deletion();
CREATE TRIGGER private_draft_truncate_guard BEFORE TRUNCATE ON creator_draft_private.drafts
FOR EACH STATEMENT EXECUTE FUNCTION creator_draft_private.guard_draft_deletion();

-- Resolve authority on every request, including retries and historical reads.
-- No role/user metadata, actor argument, admin override or service key.
CREATE FUNCTION creator_draft_private.actor()
RETURNS uuid LANGUAGE plpgsql STABLE SET search_path TO pg_catalog AS $$
DECLARE v_actor uuid := auth.uid(); v_session uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM creator_draft_private.settings WHERE singleton AND enabled)
 THEN RAISE EXCEPTION 'Private creator storage disabled' USING ERRCODE='42501'; END IF;
 IF v_actor IS NULL OR auth.jwt()->>'is_anonymous' IS DISTINCT FROM 'false'
 OR auth.jwt()->>'role' IS DISTINCT FROM 'authenticated'
 THEN RAISE EXCEPTION 'Permanent signed-in account required' USING ERRCODE='42501'; END IF;
 v_session := (auth.jwt()->>'session_id')::uuid;
 IF v_session IS NULL OR NOT EXISTS(
 SELECT 1 FROM auth.users u JOIN auth.sessions s ON s.user_id=u.id
 WHERE u.id=v_actor AND u.is_anonymous IS FALSE AND u.deleted_at IS NULL
 AND (u.banned_until IS NULL OR u.banned_until<=now()) AND s.id=v_session
 AND (s.not_after IS NULL OR s.not_after>now()))
 THEN RAISE EXCEPTION 'Active account session required' USING ERRCODE='42501'; END IF;
 RETURN v_actor;
END $$;

-- DB quarantine boundary, not a semantic or source validator. The shared JS
-- reader validates all card shapes on both sides of the transport. The DB
-- independently rejects authority fields, bad structure, unsafe keys and abuse.
CREATE FUNCTION creator_draft_private.check_contract(p jsonb)
RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path TO pg_catalog AS $$
DECLARE d jsonb; b jsonb; k text; n integer; invalid boolean;
BEGIN
 IF p IS NULL OR jsonb_typeof(p) IS DISTINCT FROM 'object'
 OR octet_length(p::text)>262144
 THEN RAISE EXCEPTION 'Draft exceeds storage boundary' USING ERRCODE='22023'; END IF;
 IF (p-'format'-'draft')<>'{}'::jsonb OR p->>'format' IS DISTINCT FROM 'DNDNext-creator-draft-1'
 THEN RAISE EXCEPTION 'Versioned draft required' USING ERRCODE='22023'; END IF;
 d:=p->'draft';
 IF jsonb_typeof(d) IS DISTINCT FROM 'object' OR d->'draftOnly' IS DISTINCT FROM 'true'::jsonb
 OR (d-ARRAY['draftOnly','kind','name','sourceKey','activation','targeting','lifecycle','blocks','review'])<>'{}'::jsonb
 THEN RAISE EXCEPTION 'Draft-only envelope required' USING ERRCODE='22023'; END IF;
 k:=d->>'kind';
 IF k IS NULL OR k NOT IN ('spell','item','potion')
 OR jsonb_typeof(d->'name') IS DISTINCT FROM 'string' OR btrim(d->>'name')='' OR char_length(d->>'name')>300
 OR jsonb_typeof(d->'sourceKey') IS DISTINCT FROM 'string'
 OR NOT (d->>'sourceKey'='custom' OR (d->>'sourceKey' ~ '^[a-z0-9][a-z0-9-]*\|[A-Z0-9-]+$' AND char_length(d->>'sourceKey')<=240))
 OR jsonb_typeof(d->'activation') IS DISTINCT FROM 'object'
 OR jsonb_typeof(d->'targeting') IS DISTINCT FROM 'object'
 OR jsonb_typeof(d->'lifecycle') IS DISTINCT FROM 'object'
 OR jsonb_typeof(d->'blocks') IS DISTINCT FROM 'array'
 THEN RAISE EXCEPTION 'Invalid draft envelope' USING ERRCODE='22023'; END IF;
 IF jsonb_array_length(d->'blocks')>500
 THEN RAISE EXCEPTION 'Too many cards' USING ERRCODE='22023'; END IF;
 FOR b IN SELECT value FROM jsonb_array_elements(d->'blocks') LOOP
  IF jsonb_typeof(b) IS DISTINCT FROM 'object' OR
   (b-ARRAY['sourceKey','index','operation','path','when','params','requires','field','start','end','topics','assignment','terms','links','extraCosts','previousSource'])<>'{}'::jsonb
   OR jsonb_typeof(b->'sourceKey') IS DISTINCT FROM 'string'
   OR jsonb_typeof(b->'operation') IS DISTINCT FROM 'string' OR btrim(b->>'operation')='' OR char_length(b->>'operation')>300
   OR jsonb_typeof(b->'when') IS DISTINCT FROM 'string' OR btrim(b->>'when')='' OR char_length(b->>'when')>300
   OR jsonb_typeof(b->'params') IS DISTINCT FROM 'object'
  THEN RAISE EXCEPTION 'Invalid draft card' USING ERRCODE='22023'; END IF;
 END LOOP;
 -- Walk only to max depth+1. The byte limit bounds work even for hostile JSON.
 WITH RECURSIVE walk(v,depth,key_name) AS (
  SELECT p,0,NULL::text
  UNION ALL
  SELECT child.v,w.depth+1,child.key_name FROM walk w CROSS JOIN LATERAL (
   SELECT e.value AS v,e.key AS key_name FROM jsonb_each(CASE WHEN jsonb_typeof(w.v)='object' THEN w.v ELSE '{}'::jsonb END) e
   UNION ALL SELECT e.value,NULL::text FROM jsonb_array_elements(CASE WHEN jsonb_typeof(w.v)='array' THEN w.v ELSE '[]'::jsonb END) e
  ) child WHERE w.depth<=40
 )
 SELECT count(*),coalesce(bool_or(depth>40 OR key_name IN ('__proto__','constructor','prototype')
 OR CASE WHEN jsonb_typeof(v)='number' THEN abs((v #>> '{}')::numeric)>1.7976931348623157e308::numeric ELSE false END),false)
 INTO n,invalid FROM walk;
 IF invalid OR n>200000 THEN RAISE EXCEPTION 'Unsafe draft JSON' USING ERRCODE='22023'; END IF;
 RETURN k;
END $$;

CREATE FUNCTION creator_draft_private.receipt(d creator_draft_private.drafts,r creator_draft_private.revisions,p_replayed boolean)
RETURNS jsonb LANGUAGE sql STABLE SET search_path TO pg_catalog AS $$
 SELECT jsonb_build_object('draft_id',d.id,'kind',d.kind,'head_revision',d.head_revision,
 'revision',r.revision,'base_revision',r.base_revision,'request_id',r.request_id,
 'restored_from',r.restored_from,'contract',r.contract,'content_digest',r.content_digest,
 'created_at',r.created_at,'replayed',p_replayed,'executable',false,'published',false)
$$;

-- Per-account serialization bounds quota and makes concurrent retries deterministic.
-- Draft locks/ownership are always rechecked before revealing a historical receipt.
CREATE FUNCTION creator_draft_private.save_draft(
 p_draft_id uuid,p_expected_revision integer,p_request_id uuid,p_contract jsonb,p_restore_revision integer
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_private.actor(); k text; d creator_draft_private.drafts;
 r creator_draft_private.revisions; old_contract jsonb; b integer;
BEGIN
 IF p_draft_id IS NULL OR p_request_id IS NULL OR p_expected_revision IS NULL OR p_expected_revision NOT BETWEEN 0 AND 100
 OR (p_restore_revision IS NOT NULL AND (p_restore_revision<1 OR p_restore_revision>p_expected_revision))
 THEN RAISE EXCEPTION 'Invalid revision request' USING ERRCODE='22023'; END IF;
 k:=creator_draft_private.check_contract(p_contract);
 b:=octet_length(p_contract::text);
 PERFORM pg_advisory_xact_lock(hashtextextended('dndnext-creator-private-account:'||a::text,0));
 SELECT * INTO d FROM creator_draft_private.drafts WHERE id=p_draft_id AND owner_id=a FOR UPDATE;
 IF NOT FOUND THEN
  IF p_expected_revision<>0 OR p_restore_revision IS NOT NULL
  THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
  IF (SELECT count(*) FROM creator_draft_private.drafts WHERE owner_id=a)>=100
  THEN RAISE EXCEPTION 'Draft quota reached' USING ERRCODE='54000'; END IF;
  -- Provisional lifetime identity bound caps metadata-only tombstone growth.
  -- Existing drafts can always be archived/purged; no deletion is blocked by quota.
  IF (SELECT count(*) FROM creator_draft_private.drafts WHERE owner_id=a)
    +(SELECT count(*) FROM creator_draft_private.purged_drafts WHERE owner_id=a)>=1000
  THEN RAISE EXCEPTION 'Creator identity retention limit reached' USING ERRCODE='54000'; END IF;
  INSERT INTO creator_draft_private.drafts(id,owner_id,kind,head_revision)
  VALUES(p_draft_id,a,k,0) ON CONFLICT(id) DO NOTHING RETURNING * INTO d;
  IF NOT FOUND THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
 END IF;
 SELECT * INTO r FROM creator_draft_private.revisions WHERE draft_id=d.id AND request_id=p_request_id;
 IF FOUND THEN
  IF r.base_revision<>p_expected_revision OR r.contract IS DISTINCT FROM p_contract OR r.restored_from IS DISTINCT FROM p_restore_revision
  THEN RAISE EXCEPTION 'Request ID conflicts with saved revision' USING ERRCODE='23505'; END IF;
  RETURN creator_draft_private.receipt(d,r,true);
 END IF;
 IF d.kind<>k THEN RAISE EXCEPTION 'Draft kind cannot change' USING ERRCODE='22023'; END IF;
 IF d.head_revision<>p_expected_revision THEN RAISE EXCEPTION 'Revision conflict; reload current draft' USING ERRCODE='40001'; END IF;
 IF d.head_revision>=100 THEN RAISE EXCEPTION 'Revision quota reached' USING ERRCODE='54000'; END IF;
 IF p_restore_revision IS NOT NULL THEN
  SELECT contract INTO old_contract FROM creator_draft_private.revisions
  WHERE draft_id=d.id AND revision=p_restore_revision;
  IF NOT FOUND OR old_contract IS DISTINCT FROM p_contract
  THEN RAISE EXCEPTION 'Restore does not match saved revision' USING ERRCODE='22023'; END IF;
 END IF;
 IF (SELECT coalesce(sum(r2.stored_bytes),0) FROM creator_draft_private.revisions r2
 JOIN creator_draft_private.drafts d2 ON d2.id=r2.draft_id WHERE d2.owner_id=a)+b>16777216
 THEN RAISE EXCEPTION 'Account draft storage quota reached' USING ERRCODE='54000'; END IF;
 INSERT INTO creator_draft_private.revisions(draft_id,revision,base_revision,request_id,restored_from,contract,content_digest,stored_bytes)
 VALUES(d.id,d.head_revision+1,d.head_revision,p_request_id,p_restore_revision,p_contract,
 encode(sha256(convert_to(p_contract::text,'UTF8')),'hex'),b) RETURNING * INTO r;
 UPDATE creator_draft_private.drafts SET head_revision=r.revision,updated_at=clock_timestamp()
 WHERE id=d.id AND owner_id=a RETURNING * INTO d;
 RETURN creator_draft_private.receipt(d,r,false);
END $$;

CREATE FUNCTION creator_draft_private.history(p_draft_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_private.actor(); out_rows jsonb;
BEGIN
 SELECT coalesce(jsonb_agg(jsonb_build_object('revision',r.revision,'base_revision',r.base_revision,
 'restored_from',r.restored_from,'content_digest',r.content_digest,'created_at',r.created_at)
 ORDER BY r.revision DESC),'[]'::jsonb) INTO out_rows
 FROM creator_draft_private.drafts d JOIN creator_draft_private.revisions r ON r.draft_id=d.id
 WHERE d.id=p_draft_id AND d.owner_id=a;
 RETURN out_rows;
END $$;

-- Structural checks mirror the shared JS reader's explicit card shapes and
-- safely reject noncanonical direct RPC input. Not source or rule validation.
CREATE FUNCTION creator_draft_private.label_v2(p jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO pg_catalog AS $$
 SELECT CASE WHEN jsonb_typeof(p)='string' THEN
  char_length(p#>>'{}')<=300 AND
  char_length(p#>>'{}')+(SELECT count(*) FROM regexp_split_to_table(p#>>'{}','') AS ch WHERE ch<>'' AND ascii(ch)>65535)<=300
  AND btrim(p#>>'{}',U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')<>''
 ELSE false END
$$;
CREATE FUNCTION creator_draft_private.source_v2(p jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO pg_catalog AS $$
 SELECT CASE WHEN jsonb_typeof(p)='string' THEN
  (p#>>'{}'='custom' OR p#>>'{}' ~ '^[a-z0-9][a-z0-9-]*\|[A-Z0-9-]+$') AND char_length(p#>>'{}')<=240
 ELSE false END
$$;
CREATE FUNCTION creator_draft_private.index_v2(p jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO pg_catalog AS $$
 SELECT CASE WHEN jsonb_typeof(p)='number' THEN
  (p#>>'{}')::numeric BETWEEN 0 AND 9007199254740991 AND trunc((p#>>'{}')::numeric)=(p#>>'{}')::numeric
 ELSE false END
$$;
CREATE FUNCTION creator_draft_private.strings_v2(p jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO pg_catalog AS $$
 SELECT CASE WHEN jsonb_typeof(p)='array' THEN NOT EXISTS(SELECT 1 FROM jsonb_array_elements(p) e WHERE jsonb_typeof(e.value)<>'string') ELSE false END
$$;
CREATE FUNCTION creator_draft_private.string_map_v2(p jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO pg_catalog AS $$
 SELECT CASE WHEN jsonb_typeof(p)='object' THEN NOT EXISTS(SELECT 1 FROM jsonb_each(p) e WHERE jsonb_typeof(e.value)<>'string') ELSE false END
$$;
CREATE FUNCTION creator_draft_private.check_contract_v2(p jsonb)
RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path TO pg_catalog AS $$
DECLARE k text:=creator_draft_private.check_contract(p); d jsonb:=p->'draft'; b jsonb; h jsonb; key text; j jsonb; invalid boolean;
BEGIN
 IF NOT creator_draft_private.label_v2(d->'name') OR NOT creator_draft_private.source_v2(d->'sourceKey')
 OR (d?'review' AND NOT creator_draft_private.strings_v2(d->'review'))
 THEN RAISE EXCEPTION 'Invalid draft identity or review' USING ERRCODE='22023'; END IF;
 FOR b IN SELECT value FROM jsonb_array_elements(d->'blocks') LOOP
  IF NOT creator_draft_private.source_v2(b->'sourceKey') OR NOT creator_draft_private.label_v2(b->'operation')
   OR NOT creator_draft_private.label_v2(b->'when') THEN
   RAISE EXCEPTION 'Invalid draft card identity' USING ERRCODE='22023'; END IF;
  IF b->>'sourceKey'='custom' THEN
   IF b?|ARRAY['index','requires','path','field','start','end','topics'] THEN
    RAISE EXCEPTION 'Custom card cannot claim source link' USING ERRCODE='22023'; END IF;
   IF b?'previousSource' THEN
    h:=b->'previousSource';
    IF jsonb_typeof(h) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid source history' USING ERRCODE='22023'; END IF;
    IF NOT creator_draft_private.source_v2(h->0) OR h->>0='custom' OR
     (((jsonb_array_length(h)=3 AND creator_draft_private.index_v2(h->1) AND jsonb_typeof(h->2)='array')
       OR (jsonb_array_length(h)=2 AND jsonb_typeof(h->1)='object')) IS NOT TRUE)
    THEN RAISE EXCEPTION 'Invalid source history' USING ERRCODE='22023'; END IF;
   END IF;
  ELSE
   IF b?'previousSource' THEN RAISE EXCEPTION 'Active source cannot carry historical source' USING ERRCODE='22023'; END IF;
   IF b?'index' THEN
    IF NOT creator_draft_private.index_v2(b->'index') OR jsonb_typeof(b->'requires') IS DISTINCT FROM 'array'
     OR NOT (coalesce(b->'path'='null'::jsonb,false) OR creator_draft_private.label_v2(b->'path'))
     OR b?|ARRAY['field','start','end','topics']
    THEN RAISE EXCEPTION 'Invalid indexed source card' USING ERRCODE='22023'; END IF;
    FOR j IN SELECT value FROM jsonb_array_elements(b->'requires') LOOP
     IF NOT creator_draft_private.index_v2(j) THEN RAISE EXCEPTION 'Invalid source dependency' USING ERRCODE='22023'; END IF;
     IF (j#>>'{}')::numeric >= (b->>'index')::numeric THEN RAISE EXCEPTION 'Invalid source dependency' USING ERRCODE='22023'; END IF;
    END LOOP;
   ELSE
    IF NOT creator_draft_private.label_v2(b->'field') OR NOT creator_draft_private.index_v2(b->'start')
     OR NOT creator_draft_private.index_v2(b->'end') OR NOT creator_draft_private.strings_v2(b->'topics')
     OR b?|ARRAY['requires','path']
    THEN RAISE EXCEPTION 'Invalid clause source card' USING ERRCODE='22023'; END IF;
    IF (b->>'end')::numeric < (b->>'start')::numeric THEN RAISE EXCEPTION 'Invalid source span' USING ERRCODE='22023'; END IF;
   END IF;
  END IF;
  FOREACH key IN ARRAY ARRAY['assignment','terms','links'] LOOP
   IF b?key AND NOT creator_draft_private.string_map_v2(b->key) THEN
    RAISE EXCEPTION 'Invalid draft card mapping' USING ERRCODE='22023'; END IF;
  END LOOP;
  IF b?'extraCosts' THEN
   IF jsonb_typeof(b->'extraCosts') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid additional costs' USING ERRCODE='22023'; END IF;
   IF jsonb_array_length(b->'extraCosts')>100 OR EXISTS(SELECT 1 FROM jsonb_array_elements(b->'extraCosts') e WHERE NOT creator_draft_private.string_map_v2(e.value))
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
CREATE FUNCTION creator_draft_private.valid_contract_v2(p jsonb,k text)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path TO pg_catalog AS $$
BEGIN
 RETURN creator_draft_private.check_contract_v2(p)=k;
EXCEPTION WHEN data_exception THEN RETURN false;
END $$;

-- Every lifecycle write takes account then globally scoped draft lock;
-- save reuses the original account lock and rechecks the session afterwards.
CREATE FUNCTION creator_draft_private.lock_draft_v2(a uuid,p_id uuid)
RETURNS void LANGUAGE plpgsql SET search_path TO pg_catalog AS $$
BEGIN
 IF p_id IS NULL THEN RAISE EXCEPTION 'Invalid draft ID' USING ERRCODE='22023'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('dndnext-creator-private-account:'||a::text,0));
 PERFORM pg_advisory_xact_lock(hashtextextended('dndnext-creator-private-id:'||p_id::text,0));
 IF creator_draft_private.actor() IS DISTINCT FROM a THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
END $$;
CREATE FUNCTION creator_draft_private.meta_v2(d creator_draft_private.drafts)
RETURNS jsonb LANGUAGE sql STABLE SET search_path TO pg_catalog AS $$
 SELECT jsonb_build_object('draft_id',d.id,'kind',d.kind,'head_revision',d.head_revision,
  'generation',d.generation,'archived',d.archived,'updated_at',d.updated_at)
$$;
CREATE FUNCTION creator_draft_private.save_v2(p_draft_id uuid,p_expected_revision integer,p_generation integer,p_request_id uuid,p_contract jsonb,p_restore_revision integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_private.actor(); d creator_draft_private.drafts; out_receipt jsonb;
BEGIN
 IF p_generation IS NULL OR p_generation NOT BETWEEN 0 AND 1000000000 THEN RAISE EXCEPTION 'Invalid generation' USING ERRCODE='22023'; END IF;
 PERFORM creator_draft_private.lock_draft_v2(a,p_draft_id);
 IF EXISTS(SELECT 1 FROM creator_draft_private.purged_drafts WHERE draft_id=p_draft_id) THEN
  RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
 SELECT * INTO d FROM creator_draft_private.drafts WHERE id=p_draft_id AND owner_id=a FOR UPDATE;
 IF FOUND THEN
  IF d.archived OR d.generation<>p_generation THEN RAISE EXCEPTION 'Draft lifecycle conflict' USING ERRCODE='40001'; END IF;
  IF EXISTS(SELECT 1 FROM creator_draft_private.revisions WHERE draft_id=d.id AND request_id=p_request_id AND saved_generation<>p_generation)
  THEN RAISE EXCEPTION 'Save request belongs to a previous lifecycle' USING ERRCODE='40001'; END IF;
 ELSE
  IF p_generation<>0 THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
 END IF;
 PERFORM creator_draft_private.check_contract_v2(p_contract);
 out_receipt:=creator_draft_private.save_draft(p_draft_id,p_expected_revision,p_request_id,p_contract,p_restore_revision);
 SELECT * INTO STRICT d FROM creator_draft_private.drafts WHERE id=p_draft_id AND owner_id=a;
 RETURN creator_draft_private.meta_v2(d)||jsonb_build_object('revision',(out_receipt->>'revision')::integer,'quarantined',false,'receipt',out_receipt);
END $$;
CREATE FUNCTION creator_draft_private.get_v2(p_draft_id uuid,p_revision integer)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_private.actor(); d creator_draft_private.drafts;r creator_draft_private.revisions; valid boolean;
BEGIN
 SELECT * INTO d FROM creator_draft_private.drafts WHERE id=p_draft_id AND owner_id=a;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT * INTO r FROM creator_draft_private.revisions WHERE draft_id=d.id AND revision=coalesce(p_revision,d.head_revision);
 IF NOT FOUND THEN RETURN NULL; END IF;
 valid:=creator_draft_private.valid_contract_v2(r.contract,d.kind);
 RETURN creator_draft_private.meta_v2(d)||jsonb_build_object('revision',r.revision,'quarantined',NOT valid,
  'receipt',CASE WHEN valid THEN creator_draft_private.receipt(d,r,false) ELSE NULL END);
END $$;
CREATE FUNCTION creator_draft_private.list_v2(p_kind text,p_archived boolean)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_private.actor(); out_rows jsonb;
BEGIN
 IF p_kind IS NOT NULL AND p_kind NOT IN ('spell','item','potion') THEN RAISE EXCEPTION 'Invalid kind filter' USING ERRCODE='22023'; END IF;
 SELECT coalesce(jsonb_agg(creator_draft_private.meta_v2(d)||jsonb_build_object('quarantined',NOT v.ok,
 'name',CASE WHEN v.ok THEN r.contract->'draft'->>'name' ELSE 'Quarantined draft' END)
 ORDER BY d.updated_at DESC,d.id),'[]'::jsonb) INTO out_rows
 FROM creator_draft_private.drafts d JOIN creator_draft_private.revisions r ON r.draft_id=d.id AND r.revision=d.head_revision
 CROSS JOIN LATERAL(SELECT creator_draft_private.valid_contract_v2(r.contract,d.kind) ok) v
 WHERE d.owner_id=a AND (p_kind IS NULL OR d.kind=p_kind) AND (p_archived IS NULL OR d.archived=p_archived);
 RETURN out_rows;
END $$;
CREATE FUNCTION creator_draft_private.history_v2(p_draft_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_private.history(p_draft_id)
$$;
CREATE FUNCTION creator_draft_private.archive_v2(p_draft_id uuid,p_expected_revision integer,p_generation integer,p_request_id uuid,p_archived boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_private.actor(); d creator_draft_private.drafts;
BEGIN
 IF p_expected_revision IS NULL OR p_expected_revision NOT BETWEEN 1 AND 100 OR p_generation IS NULL
 OR p_generation NOT BETWEEN 0 AND 1000000000 OR p_request_id IS NULL OR p_archived IS NULL
 THEN RAISE EXCEPTION 'Invalid lifecycle request' USING ERRCODE='22023'; END IF;
 PERFORM creator_draft_private.lock_draft_v2(a,p_draft_id);
 SELECT * INTO d FROM creator_draft_private.drafts WHERE id=p_draft_id AND owner_id=a FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
 IF d.last_transition_id=p_request_id THEN
  IF d.archived IS DISTINCT FROM p_archived OR d.generation<>p_generation+1
   OR d.last_transition_head<>p_expected_revision OR d.head_revision<>p_expected_revision
  THEN RAISE EXCEPTION 'Lifecycle request conflict' USING ERRCODE='40001'; END IF;
  RETURN creator_draft_private.meta_v2(d)||jsonb_build_object('request_id',p_request_id,'replayed',true);
 END IF;
 IF d.generation<>p_generation OR d.head_revision<>p_expected_revision OR d.archived=p_archived OR d.generation>=1000000000
 THEN RAISE EXCEPTION 'Draft lifecycle conflict' USING ERRCODE='40001'; END IF;
 UPDATE creator_draft_private.drafts SET archived=p_archived,generation=generation+1,
 last_transition_id=p_request_id,last_transition_head=head_revision,updated_at=clock_timestamp()
 WHERE id=d.id AND owner_id=a RETURNING * INTO d;
 RETURN creator_draft_private.meta_v2(d)||jsonb_build_object('request_id',p_request_id,'replayed',false);
END $$;
CREATE FUNCTION creator_draft_private.purge_v2(p_draft_id uuid,p_expected_revision integer,p_generation integer,p_request_id uuid,p_confirm boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_private.actor(); d creator_draft_private.drafts; t creator_draft_private.purged_drafts; replay boolean:=false;
BEGIN
 IF p_confirm IS DISTINCT FROM true OR p_request_id IS NULL OR p_expected_revision IS NULL
 OR p_expected_revision NOT BETWEEN 1 AND 100 OR p_generation IS NULL OR p_generation NOT BETWEEN 1 AND 1000000000
 THEN RAISE EXCEPTION 'Explicit permanent removal confirmation required' USING ERRCODE='22023'; END IF;
 PERFORM creator_draft_private.lock_draft_v2(a,p_draft_id);
 SELECT * INTO t FROM creator_draft_private.purged_drafts WHERE draft_id=p_draft_id;
 IF FOUND THEN
  IF t.owner_id<>a THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
  IF t.request_id<>p_request_id OR t.head_revision<>p_expected_revision OR t.generation<>p_generation
  THEN RAISE EXCEPTION 'Purge request conflict' USING ERRCODE='40001'; END IF;
  replay:=true;
 ELSE
  SELECT * INTO d FROM creator_draft_private.drafts WHERE id=p_draft_id AND owner_id=a FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
  IF NOT d.archived OR d.generation<>p_generation OR d.head_revision<>p_expected_revision
  THEN RAISE EXCEPTION 'Archive and reload before permanent removal' USING ERRCODE='40001'; END IF;
  IF EXISTS(SELECT 1 FROM creator_draft_private.publication_holds WHERE draft_id=d.id)
  THEN RAISE EXCEPTION 'Protected published source cannot be purged' USING ERRCODE='55000'; END IF;
  INSERT INTO creator_draft_private.purge_permits VALUES(d.id,txid_current());
  INSERT INTO creator_draft_private.purged_drafts(draft_id,owner_id,request_id,head_revision,generation)
  VALUES(d.id,a,p_request_id,d.head_revision,d.generation) RETURNING * INTO t;
  DELETE FROM creator_draft_private.revisions WHERE draft_id=d.id;
  DELETE FROM creator_draft_private.drafts WHERE id=d.id AND owner_id=a;
  DELETE FROM creator_draft_private.purge_permits WHERE draft_id=d.id AND transaction_id=txid_current();
 END IF;
 RETURN jsonb_build_object('draft_id',t.draft_id,'request_id',t.request_id,'head_revision',t.head_revision,
 'generation',t.generation,'purged_at',t.purged_at,'purged',true,'replayed',replay);
END $$;

CREATE FUNCTION public.dndnext_creator_draft_save_v1(p_draft_id uuid,p_expected_revision integer,p_generation integer,p_request_id uuid,p_contract jsonb,p_restore_revision integer)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_private.save_v2(p_draft_id,p_expected_revision,p_generation,p_request_id,p_contract,p_restore_revision)
$$;
CREATE FUNCTION public.dndnext_creator_draft_get_v1(p_draft_id uuid,p_revision integer)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_private.get_v2(p_draft_id,p_revision)
$$;
CREATE FUNCTION public.dndnext_creator_draft_list_v1(p_kind text,p_archived boolean)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_private.list_v2(p_kind,p_archived)
$$;
CREATE FUNCTION public.dndnext_creator_draft_history_v1(p_draft_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_private.history_v2(p_draft_id)
$$;
CREATE FUNCTION public.dndnext_creator_draft_archive_v1(p_draft_id uuid,p_expected_revision integer,p_generation integer,p_request_id uuid,p_archived boolean)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_private.archive_v2(p_draft_id,p_expected_revision,p_generation,p_request_id,p_archived)
$$;
CREATE FUNCTION public.dndnext_creator_draft_purge_v1(p_draft_id uuid,p_expected_revision integer,p_generation integer,p_request_id uuid,p_confirm boolean)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_private.purge_v2(p_draft_id,p_expected_revision,p_generation,p_request_id,p_confirm)
$$;
REVOKE ALL ON ALL TABLES IN SCHEMA creator_draft_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA creator_draft_private FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION creator_draft_private.save_v2(uuid,integer,integer,uuid,jsonb,integer),
 creator_draft_private.get_v2(uuid,integer),creator_draft_private.list_v2(text,boolean),
 creator_draft_private.history_v2(uuid),creator_draft_private.archive_v2(uuid,integer,integer,uuid,boolean),
 creator_draft_private.purge_v2(uuid,integer,integer,uuid,boolean) TO authenticated;
REVOKE ALL ON FUNCTION public.dndnext_creator_draft_save_v1(uuid,integer,integer,uuid,jsonb,integer),
 public.dndnext_creator_draft_get_v1(uuid,integer),public.dndnext_creator_draft_list_v1(text,boolean),
 public.dndnext_creator_draft_history_v1(uuid),public.dndnext_creator_draft_archive_v1(uuid,integer,integer,uuid,boolean),
 public.dndnext_creator_draft_purge_v1(uuid,integer,integer,uuid,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.dndnext_creator_draft_save_v1(uuid,integer,integer,uuid,jsonb,integer),
 public.dndnext_creator_draft_get_v1(uuid,integer),public.dndnext_creator_draft_list_v1(text,boolean),
 public.dndnext_creator_draft_history_v1(uuid),public.dndnext_creator_draft_archive_v1(uuid,integer,integer,uuid,boolean),
 public.dndnext_creator_draft_purge_v1(uuid,integer,integer,uuid,boolean) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
