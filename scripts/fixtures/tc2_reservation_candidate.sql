-- Disposable synthetic research. NEVER install in application or hosted DB.
DO $$ BEGIN
 IF current_database() <> 'p13_tc2_reservation_sandbox'
    OR current_setting('tc2.disposable',true) IS DISTINCT FROM 'yes'
 THEN RAISE EXCEPTION 'TC2 scratch database required'; END IF;
END $$;

-- Fixture extensions only. Keep participant rows (including removed rows)
-- and historical source bodies intact. No actual permission model.
ALTER TABLE public.encounters
 ADD COLUMN tc2_next_id uuid,
 ADD COLUMN tc2_next_round integer,
 ADD COLUMN tc2_next_index integer,
 ADD COLUMN tc2_resolution boolean NOT NULL DEFAULT false,
 ADD COLUMN tc2_reaction_pending boolean NOT NULL DEFAULT false;
ALTER TABLE public.encounter_participants ADD COLUMN tc2_removed boolean NOT NULL DEFAULT false;
CREATE TABLE private.tc2_resources (
 character_id uuid PRIMARY KEY REFERENCES public.characters(id),
 slots integer NOT NULL CHECK(slots BETWEEN 0 AND 3),
 uses integer NOT NULL CHECK(uses BETWEEN 0 AND 2),
 rests integer NOT NULL DEFAULT 0
);
CREATE TABLE private.tc2_tactical (
 participant_id uuid PRIMARY KEY REFERENCES public.encounter_participants(id),
 slots integer NOT NULL CHECK(slots BETWEEN 0 AND 3)
);

-- Cooperating fixture commands only: E then sorted C. Ordinary sheet
-- operations lock C alone; their reservation read does not lock E.
CREATE FUNCTION private.tc2_lock(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE c uuid;
BEGIN
 IF current_setting('transaction_isolation') <> 'read committed' THEN
  RAISE EXCEPTION 'TC2 fixture requires read committed';
 END IF;
 PERFORM 1 FROM public.encounters WHERE id=p_e FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 encounter missing'; END IF;
 FOR c IN SELECT DISTINCT character_id FROM public.encounter_participants
          WHERE encounter_id=p_e AND NOT tc2_removed AND character_id IS NOT NULL
          ORDER BY character_id LOOP
  PERFORM 1 FROM public.characters WHERE id=c FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TC2 character missing'; END IF;
 END LOOP;
END $$;

CREATE FUNCTION private.tc2_reserved(p_c uuid, p_except uuid DEFAULT NULL)
RETURNS boolean LANGUAGE sql VOLATILE AS $$
 SELECT EXISTS (
  SELECT 1 FROM public.encounter_participants p
  JOIN public.encounters e ON e.id=p.encounter_id
  WHERE p.character_id=p_c AND NOT p.tc2_removed
    AND e.status IN ('active','paused')
    AND (p_except IS NULL OR e.id<>p_except));
$$;

CREATE FUNCTION private.tc2_check_admission(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM public.encounter_participants p
  WHERE p.encounter_id=p_e AND NOT p.tc2_removed AND p.character_id IS NOT NULL
    AND private.tc2_reserved(p.character_id,p_e))
 THEN RAISE EXCEPTION 'TC2 reservation conflict' USING ERRCODE='23505'; END IF;
 IF EXISTS (SELECT 1 FROM public.encounter_participants p
  LEFT JOIN private.tc2_resources r ON r.character_id=p.character_id
  WHERE p.encounter_id=p_e AND NOT p.tc2_removed AND p.character_id IS NOT NULL
    AND r.character_id IS NULL)
 THEN RAISE EXCEPTION 'TC2 resource missing'; END IF;
 IF EXISTS (SELECT character_id FROM public.encounter_participants
  WHERE encounter_id=p_e AND NOT tc2_removed AND character_id IS NOT NULL
  GROUP BY character_id HAVING count(*)>1)
 THEN RAISE EXCEPTION 'TC2 duplicate canonical participant'; END IF;
END $$;

CREATE FUNCTION private.tc2_start(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 PERFORM private.tc2_lock(p_e);
 PERFORM private.tc2_check_admission(p_e);
 -- Exact historical Start is retained as the staged lifecycle authority.
 PERFORM public.admin_start_encounter_v1(p_e);
 INSERT INTO private.tc2_tactical(participant_id,slots)
 SELECT p.id,r.slots FROM public.encounter_participants p
 JOIN private.tc2_resources r ON r.character_id=p.character_id
 WHERE p.encounter_id=p_e AND NOT p.tc2_removed;
END $$;

CREATE FUNCTION private.tc2_pause(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 PERFORM private.tc2_lock(p_e);
 IF NOT EXISTS(SELECT 1 FROM public.encounters WHERE id=p_e AND status='active')
 THEN RAISE EXCEPTION 'TC2 active required'; END IF;
 PERFORM public.admin_set_encounter_status_v1(p_e,'paused');
END $$;

CREATE FUNCTION private.tc2_remove(p_e uuid,p_p uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE e public.encounters%rowtype; ordered uuid[]; cursor_id uuid;
 i integer; j integer; n integer; next_id uuid; next_round integer; next_index integer;
BEGIN
 PERFORM private.tc2_lock(p_e);
 SELECT * INTO e FROM public.encounters WHERE id=p_e;
 IF e.status<>'paused' OR e.tc2_reaction_pending THEN
  RAISE EXCEPTION 'TC2 paused without pending reaction required';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM public.encounter_participants WHERE id=p_p
  AND encounter_id=p_e AND NOT tc2_removed)
 THEN RAISE EXCEPTION 'TC2 participant missing'; END IF;
 cursor_id:=coalesce(e.tc2_next_id,e.active_participant_id);
 IF cursor_id=p_p THEN
  -- Include the removed cursor when defeated; use the established initiative key.
  SELECT array_agg(id ORDER BY initiative DESC NULLS LAST,
   initiative_tiebreaker DESC NULLS LAST,created_at,id) INTO ordered
  FROM public.encounter_participants WHERE encounter_id=p_e AND NOT tc2_removed;
  i:=array_position(ordered,p_p);
  n:=cardinality(ordered);
  next_round:=coalesce(e.tc2_next_round,e.round);
  next_index:=coalesce(e.tc2_next_index,e.turn_index+1);
  FOR step IN 1..n LOOP
   j:=((i-1+step)%n)+1;
   IF ordered[j]<>p_p AND EXISTS(SELECT 1 FROM public.encounter_participants
            WHERE id=ordered[j] AND NOT is_defeated AND initiative IS NOT NULL) THEN
    next_id:=ordered[j];
    IF i-1+step>=n THEN next_round:=next_round+1; next_index:=0; END IF;
    EXIT;
   END IF;
  END LOOP;
  UPDATE public.encounters SET active_participant_id=NULL,
   tc2_next_id=next_id,tc2_next_round=CASE WHEN next_id IS NULL THEN NULL ELSE next_round END,
   tc2_next_index=CASE WHEN next_id IS NULL THEN NULL ELSE next_index END,
   tc2_resolution=(next_id IS NULL) WHERE id=p_e;
 END IF;
 UPDATE public.encounter_participants SET tc2_removed=true WHERE id=p_p;
 IF NOT EXISTS(SELECT 1 FROM public.encounter_participants WHERE encounter_id=p_e
   AND NOT tc2_removed AND NOT is_defeated AND initiative IS NOT NULL) THEN
  UPDATE public.encounters SET tc2_resolution=true,tc2_next_id=NULL,
   tc2_next_round=NULL,tc2_next_index=NULL WHERE id=p_e;
 END IF;
 UPDATE public.encounters SET version=version+1 WHERE id=p_e;
 INSERT INTO public.encounter_combat_log(encounter_id,round,turn_index,actor_participant_id,
  event_type,summary,detail)
 VALUES(p_e,e.round,e.turn_index,p_p,'fixture_removed','Synthetic paused removal',
  jsonb_build_object('participantId',p_p,'continuation',next_id));
END $$;

CREATE FUNCTION private.tc2_resume(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE e public.encounters%rowtype; target uuid;
BEGIN
 PERFORM private.tc2_lock(p_e);
 SELECT * INTO e FROM public.encounters WHERE id=p_e;
 IF e.status<>'paused' OR e.tc2_resolution OR e.tc2_reaction_pending THEN
  RAISE EXCEPTION 'TC2 GM resolution required';
 END IF;
 PERFORM private.tc2_check_admission(p_e);
 target:=coalesce(e.tc2_next_id,e.active_participant_id);
 IF NOT EXISTS(SELECT 1 FROM public.encounter_participants
  WHERE encounter_id=p_e AND id=target AND NOT tc2_removed AND NOT is_defeated
    AND initiative IS NOT NULL)
 THEN RAISE EXCEPTION 'TC2 continuation invalid'; END IF;
 IF EXISTS(SELECT 1 FROM public.encounter_participants p
  LEFT JOIN private.tc2_resources r ON r.character_id=p.character_id
  LEFT JOIN private.tc2_tactical t ON t.participant_id=p.id
  WHERE p.encounter_id=p_e AND NOT p.tc2_removed AND p.character_id IS NOT NULL
    AND (t.participant_id IS NULL OR r.slots IS DISTINCT FROM t.slots))
 THEN RAISE EXCEPTION 'TC2 resource mismatch'; END IF;
 -- Exact Status changes lifecycle, not Start; the cursor-only continuation
 -- leaves counters intact. Real start/end effects remain a separate gate.
 PERFORM public.admin_set_encounter_status_v1(p_e,'active');
 UPDATE public.encounters SET active_participant_id=target,
  round=coalesce(e.tc2_next_round,e.round),turn_index=coalesce(e.tc2_next_index,e.turn_index),
  tc2_next_id=NULL,tc2_next_round=NULL,tc2_next_index=NULL
 WHERE id=p_e;
END $$;

CREATE FUNCTION private.tc2_finish(p_e uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 PERFORM private.tc2_lock(p_e);
 IF NOT EXISTS(SELECT 1 FROM public.encounters WHERE id=p_e AND status IN ('active','paused'))
 THEN RAISE EXCEPTION 'TC2 encounter not reserved'; END IF;
 PERFORM public.admin_set_encounter_status_v1(p_e,'resolved');
END $$;

CREATE FUNCTION private.tc2_sheet(p_c uuid,p_kind text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 IF current_setting('transaction_isolation') <> 'read committed' THEN
  RAISE EXCEPTION 'TC2 fixture requires read committed';
 END IF;
 PERFORM 1 FROM public.characters WHERE id=p_c FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 character missing'; END IF;
 IF private.tc2_reserved(p_c) THEN RAISE EXCEPTION 'TC2 reserved resource' USING ERRCODE='55000'; END IF;
 CASE p_kind
 WHEN 'spend' THEN UPDATE private.tc2_resources SET slots=slots-1 WHERE character_id=p_c;
 WHEN 'restore' THEN UPDATE private.tc2_resources SET slots=3 WHERE character_id=p_c;
 WHEN 'use' THEN UPDATE private.tc2_resources SET uses=uses-1 WHERE character_id=p_c;
 WHEN 'rest' THEN UPDATE private.tc2_resources SET slots=3,uses=2,rests=rests+1 WHERE character_id=p_c;
 ELSE RAISE EXCEPTION 'TC2 unsupported sheet operation';
 END CASE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TC2 resource missing'; END IF;
END $$;

CREATE FUNCTION private.tc2_tactical_spend(p_e uuid,p_p uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE c uuid; remaining integer;
BEGIN
 PERFORM private.tc2_lock(p_e);
 IF NOT EXISTS(SELECT 1 FROM public.encounters WHERE id=p_e AND status='active'
       AND active_participant_id=p_p) THEN RAISE EXCEPTION 'TC2 active turn required'; END IF;
 SELECT character_id INTO c FROM public.encounter_participants WHERE id=p_p
  AND encounter_id=p_e AND NOT tc2_removed AND NOT is_defeated;
 IF c IS NULL THEN RAISE EXCEPTION 'TC2 canonical participant required'; END IF;
 SELECT slots INTO remaining FROM private.tc2_resources WHERE character_id=c;
 IF remaining IS NULL OR remaining<=0 OR NOT EXISTS(SELECT 1 FROM private.tc2_tactical
  WHERE participant_id=p_p AND slots=remaining)
 THEN RAISE EXCEPTION 'TC2 resource mismatch or insufficient slots'; END IF;
 UPDATE private.tc2_resources SET slots=slots-1 WHERE character_id=c;
 UPDATE private.tc2_tactical SET slots=slots-1 WHERE participant_id=p_p;
END $$;
