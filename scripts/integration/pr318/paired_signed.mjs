import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { pairedSql, rpcs } from "./paired_sources.mjs";
import { runPairedBrowser } from "./paired_browser.mjs";

const env = process.env;
for (const [key, value] of Object.entries({
  CI: "true", GITHUB_ACTIONS: "true", DNDNEXT_PR318_PAIRED_CONFIRM: "DISPOSABLE_PR318_PG17_ONLY",
  PGHOST: "127.0.0.1", PGPORT: "54322", PGUSER: "postgres", PGDATABASE: "postgres",
  DNDNEXT_ADMIN_NOTICE_LOCAL_URL: "http://127.0.0.1:54321",
})) assert.equal(env[key], value, `Unsafe paired environment ${key}`);

const url = env.DNDNEXT_ADMIN_NOTICE_LOCAL_URL;
const key = env.DNDNEXT_ADMIN_NOTICE_LOCAL_ANON_KEY;
assert.ok(key);
const db = sql => execFileSync("psql", ["-X", "-qAt", "-v", "ON_ERROR_STOP=1"], {
  input: sql, encoding: "utf8", timeout: 15000,
}).trim();
assert.match(db("SHOW server_version;"), /^17\./);
const lit = value => "'" + String(value).replaceAll("'", "''") + "'";
const client = () => createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const password = `Paired-${randomUUID()}-Q9!`;
const users = {};
for (const [label, role] of Object.entries({
  admin: "admin", gm: "gm", dm: "dm", player: "player", unknown: "unknown",
  upper: "GM", creator: "player", editor: "player", inventory: "player",
})) {
  const signed = client();
  const email = `paired-${label}-${randomUUID()}@example.invalid`;
  assert.ifError((await signed.auth.signUp({email, password})).error);
  const login = await signed.auth.signInWithPassword({email, password});
  assert.ifError(login.error);
  const uid = login.data.user.id;
  assert.equal((await signed.auth.getClaims()).data.claims.sub, uid);
  users[label] = {uid, role, email, signed};
}
const event = randomUUID();
const character = randomUUID();
const excluded = randomUUID();
const noticeName = "Paired hidden character";
const personName = "Paired site account";
const suite = pairedSql();
db(`
  CREATE TABLE public.user_profiles(id uuid PRIMARY KEY REFERENCES auth.users(id), role text);
  CREATE TABLE public.players(user_id uuid PRIMARY KEY REFERENCES auth.users(id), name text);
  REVOKE ALL ON public.user_profiles, public.players FROM PUBLIC, anon, authenticated;
  INSERT INTO public.user_profiles VALUES ${Object.values(users).map(u => `(${lit(u.uid)},${lit(u.role)})`).join(",")};
  INSERT INTO public.players VALUES (${lit(users.player.uid)},${lit(personName)});
  INSERT INTO private.admin_notice_auth_fixture_admins VALUES (${lit(users.admin.uid)});
  ALTER TABLE public.characters ADD COLUMN is_hidden boolean NOT NULL DEFAULT false, ADD COLUMN secret text;
  REVOKE ALL ON public.characters FROM PUBLIC, anon, authenticated;
  INSERT INTO public.characters(id,name,is_hidden,secret)
    VALUES (${lit(character)},${lit(noticeName)},true,'PAIRED_GM_SECRET');
  INSERT INTO public.character_level_events(id,character_id,event_type,created_by,details)
    VALUES (${lit(event)},${lit(character)},'player_character_created',${lit(users.creator.uid)},'{"story":"PAIRED_PRIVATE_STORY"}'),
           (${lit(excluded)},${lit(character)},'level_up',${lit(users.creator.uid)},'{"private":"PAIRED_RAW_DETAILS"}');
  INSERT INTO public.character_permissions(character_id,user_id,can_edit,can_inventory) VALUES
    (${lit(character)},${lit(users.editor.uid)},true,false),(${lit(character)},${lit(users.inventory.uid)},false,true);
  ${readFileSync("sql/20260921_01_admin_site_activity_v1.sql","utf8")}
  ${suite.recorder}
  ${suite.candidate}
  NOTIFY pgrst, 'reload schema';
`);
const signedCall = async (who, fn, args) => {
  const result = await (users[who]?.signed ?? client()).rpc(fn,args);
  assert.ifError(result.error);
  return result.data;
};
const waitForCatalog = async (fn, args, missing = false) => {
  for (let attempt = 0; attempt < 20; attempt++) {
    const result = await users.admin.signed.rpc(fn,args);
    if (missing ? result.error?.code === "PGRST202" : !result.error) return;
    await new Promise(r => setTimeout(r,300));
  }
  assert.fail("Local PostgREST catalog did not reach expected state");
};
await waitForCatalog(rpcs.manager);
const anonVisit = randomUUID();
const signedVisit = randomUUID();
await signedCall("anon", "record_site_visit_v1", {p_visitor_key:anonVisit,p_path:"/paired-landing"});
await signedCall("player", "record_site_visit_v1", {p_visitor_key:signedVisit,p_path:"/paired-player"});
assert.equal(db(`SELECT user_id FROM public.site_visit_activity WHERE visitor_key=${lit(signedVisit)};`), users.player.uid);
await signedCall("anon", "record_site_visit_v1", {p_visitor_key:signedVisit,p_path:"/" + "x".repeat(250)});
assert.equal(db(`SELECT concat(CASE WHEN user_id IS NULL THEN 'signed-out' ELSE 'signed-in' END,':',length(last_path),':',visit_count) FROM public.site_visit_activity WHERE visitor_key=${lit(signedVisit)};`), "signed-out:240:1");
const original = await signedCall("admin","get_recent_site_activity_v1");
assert.equal(Object.keys(original[0]).length,12);
const expectedNoticeFields = ["character_id","character_name","created_at","created_by","creator_email","event_id","reviewed_at","unread_total"];
for (const who of ["admin","gm","dm"]) {
  const rows = await signedCall(who,rpcs.activity);
  assert.deepEqual(rows,original);
  const notices = await signedCall(who,rpcs.notices,{p_limit:80});
  const row = notices.find(value => value.event_id === event);
  assert.ok(row);
  assert.deepEqual(Object.keys(row).sort(),expectedNoticeFields);
  assert.equal(row.character_id,character);
  assert.equal(row.reviewed_at,null);
  assert.ok(!notices.some(value => value.event_id === excluded));
}
for (const who of ["gm","dm"]) {
  assert.equal((await users[who].signed.rpc("get_recent_site_activity_v1")).error?.code,"42501");
  assert.equal((await users[who].signed.rpc("get_admin_character_creation_notices_v1")).error?.code,"42501");
}
for (const who of ["anon","player","unknown","upper","creator","editor","inventory"]) {
  const signed = users[who]?.signed ?? client();
  for (const [fn,args] of [[rpcs.activity,undefined],[rpcs.notices,{p_limit:80}],[rpcs.review,{p_event_id:event}]]) {
    const {error} = await signed.rpc(fn,args);
    assert.ok(error && (error.code === "42501" || (who === "anon" && error.code === "PGRST202")), "Paired RPC authorization changed");
  }
}
for (const {signed} of Object.values(users)) {
  for (const table of ["site_visit_activity","character_level_events"]) {
    const result = await signed.from(table).select("*").limit(1);
    assert.ok(result.error || result.data.length === 0,`Raw ${table} exposed`);
  }
}
assert.equal((await users.admin.signed.rpc(rpcs.review,{p_event_id:excluded})).error?.code,"P0002");
const countReceipts = () => Number(db(`SELECT count(*) FROM private.admin_character_creation_notice_reviews WHERE event_id=${lit(event)};`));
assert.equal(countReceipts(),0);
const sourceFingerprint = () => db("SELECT md5(string_agg(to_jsonb(e)::text, '' ORDER BY id)) FROM public.character_level_events e;");
const before = sourceFingerprint();
console.log("PASS PR318-PAIR-SQL: original 12-field activity parity, committed-event projection, exact current-role matrix, raw-table denial and final recorder behavior.");
await runPairedBrowser({
  users, password, character, noticeName, personName,
  demote: () => db(`UPDATE public.user_profiles SET role='player' WHERE id=${lit(users.dm.uid)};`),
  removeNoticeReader: async () => {
    db(`DROP FUNCTION public.${rpcs.notices}(integer); NOTIFY pgrst, 'reload schema';`);
    await waitForCatalog(rpcs.notices,{p_limit:80},true);
  },
  checkReceipts: () => {
    const actorIds = db(`SELECT admin_user_id FROM private.admin_character_creation_notice_reviews WHERE event_id=${lit(event)} ORDER BY admin_user_id;`).split("\n");
    assert.deepEqual(actorIds,[users.admin.uid,users.gm.uid].sort());
  },
});
const first = await signedCall("admin",rpcs.review,{p_event_id:event});
assert.equal(await signedCall("admin",rpcs.review,{p_event_id:event}),first);
assert.equal(countReceipts(),2);
assert.equal(sourceFingerprint(),before);
db(`REVOKE EXECUTE ON FUNCTION public.${rpcs.activity}(), public.${rpcs.review}(uuid) FROM authenticated;`);
assert.equal((await users.gm.signed.rpc(rpcs.activity)).error?.code,"42501");
assert.equal((await users.gm.signed.rpc(rpcs.review,{p_event_id:event})).error?.code,"42501");
assert.ok((await signedCall("admin","get_recent_site_activity_v1")).length);
assert.ok((await signedCall("admin","get_admin_character_creation_notices_v1")).some(row => row.event_id===event));
assert.equal(countReceipts(),2);
console.log("PASS PR318-PAIR-ROLLBACK: scoped RPC rollback denies paired access while original Admin endpoints, source events and per-reviewer receipts survive.");
