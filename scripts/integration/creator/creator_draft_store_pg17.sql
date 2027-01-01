-- RESEARCH ONLY: isolated PG17/GoTrue/PostgREST draft persistence.
-- Not a migration. No catalog, assignment, publication, crafting or execution path.
BEGIN;
DO $guard$
BEGIN
 IF current_database()<>'postgres'
 OR current_setting('server_version_num')::int NOT BETWEEN 170000 AND 179999
 OR current_setting('dndnext.creator_fixture',true) IS DISTINCT FROM 'DISPOSABLE_CREATOR_DRAFT_STORE_ONLY'
 OR to_regclass('auth.users') IS NULL OR to_regclass('auth.sessions') IS NULL
 OR to_regclass('public.spells_catalog') IS NOT NULL
 OR to_regclass('public.items_catalog') IS NOT NULL
 OR to_regclass('public.characters') IS NOT NULL
 OR EXISTS(SELECT 1 FROM auth.users)
 THEN RAISE EXCEPTION 'Requires fresh disposable creator store fixture'; END IF;
END $guard$;
CREATE SCHEMA creator_draft_research;
REVOKE ALL ON SCHEMA creator_draft_research FROM PUBLIC,anon,authenticated,service_role;
GRANT USAGE ON SCHEMA creator_draft_research TO authenticated;
CREATE TABLE creator_draft_research.drafts(
 id uuid PRIMARY KEY,
 owner_id uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('spell','item','potion')),
 head_revision integer NOT NULL CHECK(head_revision BETWEEN 0 AND 100),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX creator_draft_owner_idx ON creator_draft_research.drafts(owner_id,updated_at DESC,id);
CREATE TABLE creator_draft_research.revisions(
 draft_id uuid NOT NULL REFERENCES creator_draft_research.drafts(id),
 revision integer NOT NULL CHECK(revision BETWEEN 1 AND 100),
 base_revision integer NOT NULL CHECK(base_revision=revision-1),
 request_id uuid NOT NULL,
 restored_from integer CHECK(restored_from>0 AND restored_from<=base_revision),
 contract jsonb NOT NULL,
 content_digest text NOT NULL CHECK(content_digest ~ '^[0-9a-f]{64}$'),
 stored_bytes integer NOT NULL CHECK(stored_bytes BETWEEN 1 AND 262144),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(draft_id,revision),
 UNIQUE(draft_id,request_id),
 FOREIGN KEY(draft_id,restored_from) REFERENCES creator_draft_research.revisions(draft_id,revision)
);
ALTER TABLE creator_draft_research.drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_draft_research.revisions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON creator_draft_research.drafts,creator_draft_research.revisions FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION creator_draft_research.immutable_revision()
RETURNS trigger LANGUAGE plpgsql SET search_path TO pg_catalog AS $$
BEGIN
 RAISE EXCEPTION 'Creator revision is immutable' USING ERRCODE='55000';
END $$;
CREATE TRIGGER creator_revision_row_guard BEFORE UPDATE OR DELETE ON creator_draft_research.revisions
FOR EACH ROW EXECUTE FUNCTION creator_draft_research.immutable_revision();
CREATE TRIGGER creator_revision_truncate_guard BEFORE TRUNCATE ON creator_draft_research.revisions
FOR EACH STATEMENT EXECUTE FUNCTION creator_draft_research.immutable_revision();

-- Resolve authority on every request, including retries and historical reads.
-- No role/user metadata, actor argument, admin override or service key.
CREATE FUNCTION creator_draft_research.actor()
RETURNS uuid LANGUAGE plpgsql STABLE SET search_path TO pg_catalog AS $$
DECLARE v_actor uuid := auth.uid(); v_session uuid;
BEGIN
 IF v_actor IS NULL OR auth.jwt()->>'is_anonymous' IS DISTINCT FROM 'false'
 OR auth.jwt()->>'role' IS DISTINCT FROM 'authenticated'
 THEN RAISE EXCEPTION 'Permanent signed-in account required' USING ERRCODE='42501'; END IF;
 v_session := (auth.jwt()->>'session_id')::uuid;
 IF v_session IS NULL OR NOT EXISTS(
 SELECT 1 FROM auth.users u JOIN auth.sessions s ON s.user_id=u.id
 WHERE u.id=v_actor AND u.is_anonymous IS FALSE AND s.id=v_session
 AND (s.not_after IS NULL OR s.not_after>now()))
 THEN RAISE EXCEPTION 'Active account session required' USING ERRCODE='42501'; END IF;
 RETURN v_actor;
END $$;

-- DB quarantine boundary, not a semantic or source validator. The shared JS
-- reader validates all card shapes on both sides of the transport. The DB
-- independently rejects authority fields, bad structure, unsafe keys and abuse.
CREATE FUNCTION creator_draft_research.check_contract(p jsonb)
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

CREATE FUNCTION creator_draft_research.receipt(d creator_draft_research.drafts,r creator_draft_research.revisions,p_replayed boolean)
RETURNS jsonb LANGUAGE sql STABLE SET search_path TO pg_catalog AS $$
 SELECT jsonb_build_object('draft_id',d.id,'kind',d.kind,'head_revision',d.head_revision,
 'revision',r.revision,'base_revision',r.base_revision,'request_id',r.request_id,
 'restored_from',r.restored_from,'contract',r.contract,'content_digest',r.content_digest,
 'created_at',r.created_at,'replayed',p_replayed,'executable',false,'published',false)
$$;

-- Per-account serialization bounds quota and makes concurrent retries deterministic.
-- Draft locks/ownership are always rechecked before revealing a historical receipt.
CREATE FUNCTION creator_draft_research.save_draft(
 p_draft_id uuid,p_expected_revision integer,p_request_id uuid,p_contract jsonb,p_restore_revision integer
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_research.actor(); k text; d creator_draft_research.drafts;
 r creator_draft_research.revisions; old_contract jsonb; b integer;
BEGIN
 IF p_draft_id IS NULL OR p_request_id IS NULL OR p_expected_revision IS NULL OR p_expected_revision NOT BETWEEN 0 AND 100
 OR (p_restore_revision IS NOT NULL AND (p_restore_revision<1 OR p_restore_revision>p_expected_revision))
 THEN RAISE EXCEPTION 'Invalid revision request' USING ERRCODE='22023'; END IF;
 k:=creator_draft_research.check_contract(p_contract);
 b:=octet_length(p_contract::text);
 PERFORM pg_advisory_xact_lock(hashtextextended('dndnext-creator-research:'||a::text,0));
 SELECT * INTO d FROM creator_draft_research.drafts WHERE id=p_draft_id AND owner_id=a FOR UPDATE;
 IF NOT FOUND THEN
  IF p_expected_revision<>0 OR p_restore_revision IS NOT NULL
  THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
  IF (SELECT count(*) FROM creator_draft_research.drafts WHERE owner_id=a)>=100
  THEN RAISE EXCEPTION 'Draft quota reached' USING ERRCODE='54000'; END IF;
  INSERT INTO creator_draft_research.drafts(id,owner_id,kind,head_revision)
  VALUES(p_draft_id,a,k,0) ON CONFLICT(id) DO NOTHING RETURNING * INTO d;
  IF NOT FOUND THEN RAISE EXCEPTION 'Draft unavailable' USING ERRCODE='42501'; END IF;
 END IF;
 SELECT * INTO r FROM creator_draft_research.revisions WHERE draft_id=d.id AND request_id=p_request_id;
 IF FOUND THEN
  IF r.base_revision<>p_expected_revision OR r.contract IS DISTINCT FROM p_contract OR r.restored_from IS DISTINCT FROM p_restore_revision
  THEN RAISE EXCEPTION 'Request ID conflicts with saved revision' USING ERRCODE='23505'; END IF;
  RETURN creator_draft_research.receipt(d,r,true);
 END IF;
 IF d.kind<>k THEN RAISE EXCEPTION 'Draft kind cannot change' USING ERRCODE='22023'; END IF;
 IF d.head_revision<>p_expected_revision THEN RAISE EXCEPTION 'Revision conflict; reload current draft' USING ERRCODE='40001'; END IF;
 IF d.head_revision>=100 THEN RAISE EXCEPTION 'Revision quota reached' USING ERRCODE='54000'; END IF;
 IF p_restore_revision IS NOT NULL THEN
  SELECT contract INTO old_contract FROM creator_draft_research.revisions
  WHERE draft_id=d.id AND revision=p_restore_revision;
  IF NOT FOUND OR old_contract IS DISTINCT FROM p_contract
  THEN RAISE EXCEPTION 'Restore does not match saved revision' USING ERRCODE='22023'; END IF;
 END IF;
 IF (SELECT coalesce(sum(r2.stored_bytes),0) FROM creator_draft_research.revisions r2
 JOIN creator_draft_research.drafts d2 ON d2.id=r2.draft_id WHERE d2.owner_id=a)+b>16777216
 THEN RAISE EXCEPTION 'Account draft storage quota reached' USING ERRCODE='54000'; END IF;
 INSERT INTO creator_draft_research.revisions(draft_id,revision,base_revision,request_id,restored_from,contract,content_digest,stored_bytes)
 VALUES(d.id,d.head_revision+1,d.head_revision,p_request_id,p_restore_revision,p_contract,
 encode(sha256(convert_to(p_contract::text,'UTF8')),'hex'),b) RETURNING * INTO r;
 UPDATE creator_draft_research.drafts SET head_revision=r.revision,updated_at=clock_timestamp()
 WHERE id=d.id AND owner_id=a RETURNING * INTO d;
 RETURN creator_draft_research.receipt(d,r,false);
END $$;

CREATE FUNCTION creator_draft_research.get_draft(p_draft_id uuid,p_revision integer)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_research.actor(); d creator_draft_research.drafts;r creator_draft_research.revisions;
BEGIN
 SELECT * INTO d FROM creator_draft_research.drafts WHERE id=p_draft_id AND owner_id=a;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT * INTO r FROM creator_draft_research.revisions WHERE draft_id=d.id AND revision=coalesce(p_revision,d.head_revision);
 IF NOT FOUND THEN RETURN NULL; END IF;
 RETURN creator_draft_research.receipt(d,r,false);
END $$;

CREATE FUNCTION creator_draft_research.list_drafts(p_kind text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_research.actor(); out_rows jsonb;
BEGIN
 IF p_kind IS NOT NULL AND p_kind NOT IN ('spell','item','potion') THEN
 RAISE EXCEPTION 'Invalid kind filter' USING ERRCODE='22023'; END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('draft_id',d.id,'kind',d.kind,
 'name',r.contract->'draft'->>'name','head_revision',d.head_revision,'content_digest',r.content_digest,
 'updated_at',d.updated_at) ORDER BY d.updated_at DESC,d.id),'[]'::jsonb) INTO out_rows
 FROM creator_draft_research.drafts d JOIN creator_draft_research.revisions r ON r.draft_id=d.id AND r.revision=d.head_revision
 WHERE d.owner_id=a AND (p_kind IS NULL OR d.kind=p_kind);
 RETURN out_rows;
END $$;

CREATE FUNCTION creator_draft_research.history(p_draft_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO pg_catalog AS $$
DECLARE a uuid:=creator_draft_research.actor(); out_rows jsonb;
BEGIN
 SELECT coalesce(jsonb_agg(jsonb_build_object('revision',r.revision,'base_revision',r.base_revision,
 'restored_from',r.restored_from,'content_digest',r.content_digest,'created_at',r.created_at)
 ORDER BY r.revision DESC),'[]'::jsonb) INTO out_rows
 FROM creator_draft_research.drafts d JOIN creator_draft_research.revisions r ON r.draft_id=d.id
 WHERE d.id=p_draft_id AND d.owner_id=a;
 RETURN out_rows;
END $$;

-- Exposed functions are invoker wrappers; the explicitly privileged helpers
-- remain in the non-exposed research schema. No direct table grants.
CREATE FUNCTION public.creator_draft_research_save_v1(p_draft_id uuid,p_expected_revision integer,p_request_id uuid,p_contract jsonb,p_restore_revision integer)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_research.save_draft(p_draft_id,p_expected_revision,p_request_id,p_contract,p_restore_revision)
$$;
CREATE FUNCTION public.creator_draft_research_get_v1(p_draft_id uuid,p_revision integer)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_research.get_draft(p_draft_id,p_revision)
$$;
CREATE FUNCTION public.creator_draft_research_list_v1(p_kind text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_research.list_drafts(p_kind)
$$;
CREATE FUNCTION public.creator_draft_research_history_v1(p_draft_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO pg_catalog AS $$
 SELECT creator_draft_research.history(p_draft_id)
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA creator_draft_research FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION creator_draft_research.save_draft(uuid,integer,uuid,jsonb,integer),
 creator_draft_research.get_draft(uuid,integer),creator_draft_research.list_drafts(text),creator_draft_research.history(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.creator_draft_research_save_v1(uuid,integer,uuid,jsonb,integer),
 public.creator_draft_research_get_v1(uuid,integer),public.creator_draft_research_list_v1(text),public.creator_draft_research_history_v1(uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.creator_draft_research_save_v1(uuid,integer,uuid,jsonb,integer),
 public.creator_draft_research_get_v1(uuid,integer),public.creator_draft_research_list_v1(text),public.creator_draft_research_history_v1(uuid)
 TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
