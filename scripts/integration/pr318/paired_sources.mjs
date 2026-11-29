import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export const originalDirectory = "docs/research/pr318-original";
export const rpcs = {
  activity: "p13_research_get_recent_site_activity_v1",
  notices: "pr318_research_get_creation_notices_v1",
  review: "pr318_research_review_creation_notice_v1",
  manager: "p13_research_current_actor_is_manager_v1",
};
export const temporaryPage = "pages/admin/__pr318_paired_research.jsx";
export const gitBlob = (bytes) => createHash("sha1")
  .update(`blob ${Buffer.byteLength(bytes)}\0`).update(bytes).digest("hex");

function pinned(path, sha) {
  const bytes = readFileSync(path);
  assert.equal(gitBlob(bytes), sha, path);
  return bytes.toString("utf8");
}

function sliceBefore(source, start, end) {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, "Original source anchors changed");
  return source.slice(from, to);
}

function replaceOnce(source, old, replacement) {
  assert.equal(source.split(old).length, 2, "Original source anchor must occur exactly once");
  return source.replace(old, replacement);
}

export function pairedSql() {
  const originalSite = pinned("sql/20260921_01_admin_site_activity_v1.sql", "e3a5c7ae7c712a8657e151cf9ccf60ffaccf465a");
  const hardening = pinned("sql/20260921_04_admin_site_activity_hardening_v1.sql", "75eeb3bb0dbf2eb16a844867d387b7b02f94bc71");
  const policy = pinned(`${originalDirectory}/pr334-role-current-policy.sql`, "6e30a02249124c29f72cc5f44b5bf83cb7427483");
  const originalNotices = pinned("sql/candidates/20261104_admin_character_creation_notices_v1.sql", "2818018280617335047e6a8fb7f09f87f49949ec");
  // Extract only the final recorder and ACL. The historical one-time data reset
  // precedes this anchor and is never executed in the paired fixture.
  const recorder = hardening.slice(hardening.indexOf("create or replace function public.record_site_visit_v1("));
  assert.ok(recorder.startsWith("create or replace function") && !recorder.includes("where user_id is not null;"));
  const manager = sliceBefore(policy, "CREATE OR REPLACE FUNCTION private.p13_research_current_actor_is_manager_v1", "CREATE OR REPLACE FUNCTION public.p13_research_get_npc_dossier_v1");
  const activity = replaceOnce(
    replaceOnce(sliceBefore(originalSite, "create or replace function public.get_recent_site_activity_v1(", "revoke all on function public.get_recent_site_activity_v1"),
      "public.get_recent_site_activity_v1(", `public.${rpcs.activity}(`),
    "if not private.current_user_is_admin() then", `if not private.${rpcs.manager}() then`);
  const noticeFunctions = [
    ["get_admin_character_creation_notices_v1", rpcs.notices, "integer"],
    ["review_admin_character_creation_notice_v1", rpcs.review, "uuid"],
  ].map(([original, candidate, type]) => {
    const body = replaceOnce(sliceBefore(originalNotices, `CREATE OR REPLACE FUNCTION public.${original}(`,
      `REVOKE ALL ON FUNCTION public.${original}`), `public.${original}(`, `public.${candidate}(`);
    return replaceOnce(body, "private.current_user_is_admin()", `private.${rpcs.manager}()`) + acl(candidate, type);
  });
  return {
    recorder,
    candidate: [manager, activity, acl(rpcs.activity, ""), ...noticeFunctions].join("\n"),
  };
}

function acl(name, args) {
  return `REVOKE ALL ON FUNCTION public.${name}(${args}) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.${name}(${args}) TO authenticated;\n`;
}

export function pairedPage() {
  const original = pinned(`${originalDirectory}/pages/admin/activity.js.txt`, "ef4381a4fe00d8f8c66abd461b2ae1e9d68d6477");
  const behavior = readFileSync("scripts/integration/pr318/paired_page_behavior.txt", "utf8");
  const begin = original.indexOf("  const loadActivity = useCallback(");
  const end = original.indexOf("  const accountCount = useMemo(", begin);
  assert.ok(begin > 0 && end > begin);
  let output = original.slice(0, begin) + behavior + "\n" + original.slice(end);
  output = replaceOnce(output, 'import { useRouter } from "next/router";\n', "");
  output = replaceOnce(output, "  const router = useRouter();\n", "");
  output = replaceOnce(output, "useMemo, useState", "useMemo, useRef, useState");
  output = replaceOnce(output, "No character creation notices yet.",
    '{noticesError ? "Notice data unavailable." : "No character creation notices yet."}');
  return output;
}
