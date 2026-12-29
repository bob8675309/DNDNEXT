import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

export async function verifyForgeProgression({ pg, uuid, q, owner, editor, inventory, outsider }) {
  const specs = [
    { key: "fighter", className: "Fighter", level: 2, xp: 300, feature: "Action Surge", next: "Martial Archetype",
      classId: "00000000-0000-0000-0000-000000000001" },
    { key: "wizard", className: "Wizard", level: 1, xp: 0, feature: "Spellcasting", next: "Arcane Recovery",
      classId: "00000000-0000-0000-0000-000000000002" },
  ];
  const rpc = (actor, id) => actor.who.rpc("get_character_progression_v1", { p_character_id: id });
  const rows = (table, where) => JSON.parse(pg(
    `SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]') FROM ${table} t WHERE ${where}`));
  for (const spec of specs) {
    const { key, className, level, xp, classId } = spec;
    const nonce = randomUUID();
    spec.name = "Forge to Class " + className;
    const story = "Fictional private creation Story " + nonce;
    const spellChoices = key === "wizard" ? ["901", "902"].map(suffix => ({
      spell_id: "00000000-0000-0000-0000-000000000" + suffix, prepared: true,
    })) : [];
    const { data: id, error } = await owner.who.rpc("create_player_character_with_private_backstory_v1", {
      p_payload: { name: spec.name, creation_request_id: nonce, secret: null, sheet: {
        classKey: key, rulesetSource: "XPHB", level,
        ...(key === "fighter" ? { startingEquipmentSelections: { mode: "package", classOption: "A", ruleset: "vanilla" } } : {}),
      } },
      p_spell_choices: spellChoices,
      p_magic_selections: spellChoices.map(choice => ({
        ...choice, source_type: "class", source_key: key, access_type: "class-list",
      })),
      p_private_backstory: story,
    });
    assert.ifError(error);
    spec.id = id;
    const binding = `character_id=${uuid(id)}`;
    const [character] = rows("public.characters", `id=${uuid(id)}`);
    assert.equal(character.name, spec.name);
    assert.equal(character.creation_request_id, nonce);
    assert.ok(character.tags.includes("player-character"));
    const [attribution] = rows("private.character_creator_attribution", binding);
    assert.equal(attribution.creator_user_id, owner.id);
    const [grant] = rows("public.character_permissions", binding);
    assert.equal(grant.user_id, owner.id);
    assert.equal(grant.can_edit, true);
    const [sheet] = rows("public.character_sheets", binding);
    assert.deepEqual([sheet.sheet.classKey, sheet.sheet.rulesetSource, Number(sheet.sheet.level)], [key, "XPHB", level]);
    const [progress] = rows("public.character_progression", binding);
    assert.deepEqual([progress.class_id, progress.class_level, progress.experience_points, progress.created_by],
      [classId, level, xp, owner.id]);
    assert.ok(progress.created_at);
    const events = rows("public.character_level_events", binding);
    const created = events.find(event => event.event_type === "player_character_created");
    assert.ok(created);
    assert.deepEqual([created.character_id, created.to_level, created.xp_after, created.created_by],
      [id, level, xp, owner.id]);
    assert.equal(rows("public.character_backstory_secrets", binding)[0].secret_text, story);
    if (key === "fighter") {
      assert.equal(rows("public.inventory_items", `owner_type='character' AND owner_id=${q(id)}`).length, 1);
      assert.equal(rows("public.character_currency", binding).length, 1);
    } else {
      const spells = rows("public.character_spells", binding);
      assert.deepEqual(spells.map(spell => spell.spell_id).sort(), spellChoices.map(choice => choice.spell_id));
      assert.ok(spells.every(spell => spell.source_key === "wizard" && spell.source_type === "class" &&
        spell.casting_stat === "int" && spell.known && spell.prepared));
    }
    spec.progress = progress;
    spec.events = events;
  }
  assert.notEqual(specs[0].id, specs[1].id);
  console.log("PASS C33-FORGE-CLASS-CREATION signed I1C created XPHB Fighter and Wizard with canonical Sheet, creator, progression, event, Story, equipment/currency and spell records");

  const [fighter] = specs;
  pg(`INSERT INTO public.character_permissions(character_id,user_id,can_inventory,can_edit,can_convert)
    VALUES (${uuid(fighter.id)},${uuid(editor.id)},false,true,false),
           (${uuid(fighter.id)},${uuid(inventory.id)},true,false,false)`);
  const protectedTables = ["characters", "character_sheets", "character_backstory_secrets", "inventory_items",
    "character_currency", "character_spells", "character_progression", "character_level_events", "character_permissions", "players"];
  const snapshot = () => protectedTables.map(name => rows("public." + name, "true"));
  const before = snapshot();
  for (const spec of specs) {
    const { data, error } = await rpc(owner, spec.id);
    assert.ifError(error);
    assert.equal(data.character.id, spec.id);
    assert.deepEqual(data.progression, spec.progress);
    assert.deepEqual(data.events, spec.events);
    assert.deepEqual([data.class.id, data.class.class_key, data.class.source, data.xp.current],
      [spec.classId, spec.key, "XPHB", spec.xp]);
    const levelRows = rows("public.class_level_progression", `class_id=${uuid(spec.classId)} AND class_level IN (${spec.level},${spec.level + 1})`);
    for (const [level, projected, feature] of [[spec.level, data.currentLevel, spec.feature],
      [spec.level + 1, data.nextLevel, spec.next]]) {
      const { raw_payload, ...persisted } = levelRows.find(row => row.class_level === level);
      assert.deepEqual(projected, persisted);
      assert.deepEqual(projected.features, [feature]);
    }
    spec.payload = data;
  }
  console.log("PASS C33-FORGE-CLASS-READBACK guarded reader returns exact persisted progression, acquisition events and catalog features for both Forge characters");
  const allowed = await rpc(editor, fighter.id);
  assert.ifError(allowed.error);
  assert.deepEqual(allowed.data, fighter.payload);
  for (const [actor, id] of [[editor, specs[1].id], [inventory, fighter.id], [outsider, fighter.id]]) {
    const { data, error } = await rpc(actor, id);
    assert.equal(data, null);
    assert.equal(error?.code, "42501");
  }
  assert.deepEqual(snapshot(), before);
  const token = (await editor.who.auth.getSession()).data.session.access_token;
  pg(`UPDATE public.character_permissions SET can_edit=false WHERE character_id=${uuid(fighter.id)} AND user_id=${uuid(editor.id)}`);
  const revokedBaseline = snapshot();
  assert.deepEqual(revokedBaseline.slice(0, -2), before.slice(0, -2));
  assert.deepEqual(revokedBaseline.at(-1), before.at(-1));
  const revoked = await rpc(editor, fighter.id);
  assert.equal(revoked.data, null);
  assert.equal(revoked.error?.code, "42501");
  assert.equal((await editor.who.auth.getSession()).data.session.access_token, token);
  assert.deepEqual(snapshot(), revokedBaseline);
  console.log("PASS C33-FORGE-CLASS-AUTHORITY signed editor, cross-character denial, inventory/unrelated denial, same-token revocation and protected-state preservation");
  const profileRole = await owner.who.rpc("c34_game_manager_capabilities_research_v1");
  assert.ifError(profileRole.error);
  assert.equal(profileRole.data.role, "player");
  assert.equal(profileRole.data.canReadNpcDossier, false);
  const profile = await owner.who.rpc("get_npc_profile_visible_v1", { p_character_id: fighter.id });
  assert.ifError(profile.error);
  assert.equal(profile.data.id, fighter.id);
  assert.deepEqual(snapshot(), revokedBaseline);
  return { fighter, snapshot, revokedBaseline };
}
