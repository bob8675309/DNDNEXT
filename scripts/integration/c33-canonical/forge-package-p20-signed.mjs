// Separate signed package-only window in the loopback PG17 Inventory job.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {loadP20Gate} from "./earned-inscribe-signed.mjs";

export async function runRestrictedPackage({held,sql,q,ok,deny,actor,directV3,outsider,
  accountSnapshot,policies,initialPolicy,activeGuards,accountGuards,fingerprint,queryRows,gear}) {
  const trigger="private.materialize_player_forge_starting_equipment_trigger_v1()";
  const ledger="private.c34_b14_p20a_earned_item_receipts";
  const intents="private.player_creation_intent_reservations_v1";
  const gate="c34_b14_p20a_temporary_signed_insert_gate";
  const authorities=()=>sql(`SELECT jsonb_build_array(
    (SELECT jsonb_agg(to_jsonb(p) ORDER BY oid) FROM pg_proc p
      WHERE pronamespace IN ('public'::regnamespace,'private'::regnamespace)),
    (SELECT jsonb_agg(to_jsonb(t) ORDER BY oid) FROM pg_trigger t WHERE NOT tgisinternal))`);
  function checkGuards() {
    assert.equal(accountGuards.length,2);
    assert.deepEqual(activeGuards(),accountGuards);
    assert.equal(sql(`SELECT count(*) FROM pg_trigger WHERE tgrelid='public.character_progression'::regclass
      AND tgname='character_progression_materialize_player_forge_starting_equipme'
      AND tgdeferrable AND tginitdeferred AND tgenabled IN ('O','A')
      AND tgfoid='${trigger}'::regprocedure`),"1");
    assert.equal(fingerprint(trigger),"23fa54dd0a6d7b42b802d613f39ea27c");
    assert.equal(fingerprint("private.materialize_player_forge_starting_equipment_v1(uuid)"),
      "653e1b9d7cc47dcff2cef33a674b97f4");
  }
  const snapshot=()=>[...accountSnapshot(),queryRows("public.character_option_grant_instances"),
    queryRows("public.player_wallets"),queryRows("public.locations")];
  const original=JSON.parse(initialPolicy);
  assert.equal(original.length,4);
  assert.equal(policies(),initialPolicy);
  checkGuards();
  const initial=authorities(),before=snapshot();
  const nonce=randomUUID();
  let player;
  sql(loadP20Gate(held));
  try {
    const active=policies();
    const all=JSON.parse(active);
    assert.equal(all.length,5);
    assert.deepEqual(all.filter(p=>p.policyname!==gate),original);
    const overlay=all.find(p=>p.policyname===gate);
    assert.deepEqual([overlay.permissive,overlay.cmd,overlay.roles],["RESTRICTIVE","INSERT",["authenticated"]]);
    assert.match(overlay.with_check,/c34_b14_p16_is_item_grant_manager_v1/);
    function restricted() {
      assert.equal(policies(),active);
      checkGuards();
      assert.equal(sql("SELECT count(*) FROM "+ledger),"0");
    }
    restricted();
    player=await actor("player","P20 independent package creator");
    assert.notEqual(player.id,outsider.id);
    const uid=q(player.id);
    assert.equal(sql("SELECT role FROM public.user_profiles WHERE id="+uid),"player");
    assert.equal(sql("SELECT count(*) FROM public.character_permissions WHERE user_id="+uid),"0");
    const ready=snapshot();
    console.log("PASS C33-FORGE-EQUIP-P20-PACKAGE-ACTIVE Stage 4 plus restrictive P20A, P16/P18 and original deferred materializer");

    // Failed COMMIT must leave the same nonce available for corrected input.
    const invalid=await directV3(nonce,"B",player);
    deny(invalid,"P0001");
    assert.match(invalid.error.message,/valid source-backed class starting equipment package/);
    assert.deepEqual(snapshot(),ready);
    assert.deepEqual(queryRows(intents,"request_id="+q(nonce)),[]);
    restricted();
    console.log("PASS C33-FORGE-EQUIP-P20-PACKAGE-ROLLBACK invalid B failed deferred validation with no intent or selected row changes");

    const id=ok(await directV3(nonce,"A",player));
    assert.match(id,/^[0-9a-f-]{36}$/);
    const where="character_id="+q(id);
    function single(table,filter=where) {
      const rows=queryRows(table,filter);
      assert.equal(rows.length,1,table);
      return rows[0];
    }
    const character=single("public.characters","creation_request_id="+q(nonce));
    assert.deepEqual([character.id,character.name,character.kind,character.is_hidden],
      [id,"P18 primary package "+nonce,"npc",true]);
    assert.ok(character.tags.includes("player-character"));
    assert.equal(single("private.character_creator_attribution").creator_user_id,player.id);
    const intent=single(intents,"request_id="+q(nonce));
    assert.deepEqual([intent.owner_user_id,intent.creation_api,intent.character_id],[player.id,"player-v3",id]);
    assert.ok(intent.completed_at);
    const progression=single("public.character_progression");
    assert.deepEqual([progression.class_level,progression.experience_points,progression.created_by],[1,0,player.id]);
    const fighter=single("public.class_catalog","id="+q(progression.class_id));
    assert.deepEqual([fighter.class_key,fighter.source],["fighter","XPHB"]);
    assert.equal(single("public.character_level_events",where+" AND event_type='player_character_created'").created_by,player.id);
    const {sheet}=single("public.character_sheets");
    assert.deepEqual([sheet.classKey,sheet.level,sheet.startingCurrencyCopper],["fighter",1,0]);
    assert.deepEqual(sheet.startingEquipmentSelections,{mode:"package",ruleset:"vanilla",classOption:"A",choices:{}});
    assert.deepEqual(sheet.startingEquipmentSummary,[{scope:"class",option:"A",itemKey:"training-dagger",name:"Training Dagger",quantity:1}]);
    const currency=single("public.character_currency");
    assert.deepEqual([currency.updated_by,currency.copper_value,currency.source_breakdown],[player.id,0,
      {mode:"package",classPackageCopper:0,backgroundPackageCopper:0,higherLevelCopper:0,higherLevelRoll:null,magicItemGuide:{}}]);
    const items=gear(id);
    assert.equal(items.length,1);
    const [item]=items, card=item.card_payload;
    assert.deepEqual([item.user_id,item.owner_type,item.owner_id,item.item_id,item.item_name,item.quantity,item.is_equipped,
      card.item_key,card.startingEquipment,card.startingEquipmentScope,card.startingEquipmentOption],
      [player.id,"character",id,"training-dagger","Training Dagger",1,false,"training-dagger",true,"class","A"]);
    assert.deepEqual(queryRows("public.inventory_items","user_id="+uid),items);
    const read=async who=>ok(await who.client.from("inventory_items").select("*").eq("id",item.id));
    assert.deepEqual(await read(player),items);
    assert.deepEqual(await read(outsider),[]);
    restricted();
    console.log("PASS C33-FORGE-EQUIP-P20-PACKAGE-CREATE corrected nonce, creator, progression, Sheet, one class dagger, exact currency and signed isolation");

    const committed=snapshot();
    assert.equal(ok(await directV3(nonce,"A",player)),id);
    deny(await directV3(nonce,"B",player),"22023");
    deny(await directV3(nonce,"A",outsider),"42501");
    assert.deepEqual(snapshot(),committed);
    for(const type of ["character","player"]) {
      deny(await player.client.from("inventory_items").insert({id:randomUUID(),user_id:player.id,
        owner_type:type,owner_id:type==="character"?id:player.id,item_id:item.item_id,
        item_name:item.item_name,item_type:item.item_type,item_rarity:item.item_rarity,
        card_payload:card,quantity:1,is_equipped:false}),"42501");
    }
    assert.deepEqual(snapshot(),committed);
    restricted();
    console.log("PASS C33-FORGE-EQUIP-P20-PACKAGE-REPLAY exact replay inert, changed and foreign denied, both direct mints denied, zero receipts");
  } finally {
    // Only the new actor and the character bound to this randomly generated request.
    const uid=player?q(player.id):"NULL";
    const selected="(SELECT id FROM public.characters WHERE creation_request_id="+q(nonce)+")";
    const children=["public.character_level_events","public.character_progression","public.character_currency",
      "public.character_backstory_secrets","private.character_creator_attribution","public.character_permissions","public.character_sheets"];
    sql(`BEGIN;
      DELETE FROM public.inventory_items WHERE owner_type='character' AND owner_id=${selected}::text AND user_id=${uid};
      DELETE FROM ${intents} WHERE request_id=${q(nonce)} AND owner_user_id=${uid};
      ${children.map(table=>"DELETE FROM "+table+" WHERE character_id="+selected+";").join("\n")}
      DELETE FROM public.characters WHERE creation_request_id=${q(nonce)};
      DELETE FROM public.players WHERE user_id=${uid};
      DELETE FROM public.user_profiles WHERE id=${uid};
      DELETE FROM auth.users WHERE id=${uid};
      DROP POLICY ${gate} ON public.inventory_items;
      DROP FUNCTION public.c34_b14_p20a_claim_earned_account_item_v1(uuid);
      DROP TABLE ${ledger};
      NOTIFY pgrst,'reload schema';
      COMMIT;`);
    assert.equal(sql("SELECT count(*) FROM auth.users WHERE id="+uid),"0");
    assert.equal(sql("SELECT to_regclass("+q(ledger)+") IS NULL"),"t");
    assert.deepEqual(snapshot(),before);
    assert.equal(policies(),initialPolicy);
    assert.equal(authorities(),initial);
    checkGuards();
  }
}
