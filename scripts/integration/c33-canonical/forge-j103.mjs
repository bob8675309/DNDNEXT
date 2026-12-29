import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const pins={
  "scripts/fixtures/forge_sheet_authority_tags_local_auth_extension_pg17.sql":"f3bf99af569a45ea496e48d06db954d8ea1309fb",
  "scripts/fixtures/forge_sheet_authority_tags_original_pg17.sql":"b02285f75d446f5874341cf3bc694ac256e1f732",
  "scripts/fixtures/forge_progression_authority_local_auth_extension_pg17.sql":"413a82dc3c1913cb5f71c28531d31e19da89e02d",
  "scripts/fixtures/forge_progression_authority_original_pg17.sql":"3a0b6caeb6712f67af7895433df15f1439b19581",
  "scripts/fixtures/forge_feat_materializer_discriminators_original_pg17.sql":"b73e418b1f3b7fdbab528a9d52efe375af72e1e8",
  "scripts/fixtures/forge_feat_materializer_local_auth_extension_pg17.sql":"e6d574baa68dea6ad93f997941b3f062a234ff98",
  "scripts/fixtures/forge_feat_materializer_original_pg17.sql":"aa60a2699796fea20213dca55c5191e2beaa24ac",
  "scripts/fixtures/forge_high_risk_original_progression_triggers_pg17.sql":"9da41b637b077ce5ab3f80e6308e0ca9b91fd002",
  "scripts/fixtures/forge_high_risk_progression_local_auth_pg17.sql":"27345348ff4587e7dbd8b26f4e3e7c6f3cc8f8bb",
  "sql/candidates/20261105_forge_progression_verified_creator_seed_v1.sql":"ecddcd514917a4d379d14b02477dfb41dbf44f29",
};

// Run inside the market setup transaction, before the restrictive overlay.
// Retain canonical Sheet ACLs instead of installing J22's reduced editor policies.
export function prerequisites(sql) {
  for(const [file,hash] of Object.entries(pins))
    assert.equal(execFileSync("git",["hash-object",file],{encoding:"utf8"}).trim(),hash,file);
  const sheet=readFileSync("scripts/fixtures/forge_sheet_authority_tags_local_auth_extension_pg17.sql","utf8")
    .split("-- Reduced single-table permissions/RLS");
  assert.equal(sheet.length,2);
  assert.equal(sql("SELECT count(*) FROM public.character_option_grant_instances"),"0");
  assert.equal(sql("SELECT string_agg(column_name,',') FROM information_schema.columns WHERE table_schema='public' AND table_name='character_option_grant_instances'"),"id");
  return sheet[0]+String.raw`
    \i scripts/fixtures/forge_progression_authority_local_auth_extension_pg17.sql
    ALTER TABLE public.character_option_grant_instances RENAME TO c33_saved_gi;
    \i scripts/fixtures/forge_feat_materializer_local_auth_extension_pg17.sql
    \i sql/candidates/20261105_forge_progression_verified_creator_seed_v1.sql
    \i scripts/fixtures/forge_high_risk_progression_local_auth_pg17.sql
    REVOKE ALL ON public.class_feature_option_catalog, public.character_class_option_grant_instances,
      public.character_option_catalog_preferred, public.character_option_catalog_all_preferred,
      public.class_feature_catalog, public.character_option_visibility FROM PUBLIC, anon, authenticated;
  `;
}

export const cleanup=`
  DROP TRIGGER character_progression_materialize_player_forge_source_magic_v1 ON public.character_progression;
  DROP TRIGGER character_progression_validate_player_forge_class_options_v1 ON public.character_progression;
  DROP TRIGGER character_progression_validate_player_forge_starting_magic_exac ON public.character_progression;
  DROP TRIGGER character_progression_validate_player_forge_authority_v1 ON public.character_progression;
  DROP TRIGGER character_progression_materialize_player_forge_feat_instances_v ON public.character_progression;
  DROP TRIGGER character_progression_seed_verified_forge_creator_v1 ON public.character_progression;
  DROP TRIGGER character_sheets_authority_fields_guard_v1 ON public.character_sheets;
  DROP TRIGGER character_sheets_sync_player_tags_v1 ON public.character_sheets;
  DROP TABLE public.character_class_option_grant_instances, public.class_feature_option_catalog,
    public.character_option_grant_instances, public.character_option_grants,
    private.player_forge_source_choice_legacy_v1, public.class_feature_catalog;
  ALTER TABLE public.c33_saved_gi RENAME TO character_option_grant_instances;
  DROP VIEW public.character_option_catalog_preferred, public.character_option_catalog_all_preferred;
  DROP TABLE public.character_option_visibility;
  DROP FUNCTION private.materialize_player_forge_source_magic_v1,
    private.validate_and_materialize_player_forge_class_options_v1,
    private.validate_player_forge_starting_magic_exactness_v1,
    private.seed_verified_forge_progression_creator_v1,
    private.materialize_player_forge_feat_instances_v1, private.cartomancer_family_v1,
    private.feat_runtime_expertise_family_v1, private.materialize_boon_energy_resistance_instance_v1,
    private.materialize_cartomancer_instance_v1, private.materialize_feat_runtime_expertise_instance_v1,
    private.validate_player_forge_authority_payload_v1, private.validate_player_forge_feat_instances_v1,
    private.normalize_player_choice_name_v1, private.player_forge_choice_option_is_valid_v1,
    public.character_source_priority_v1, private.guard_direct_character_authority_mutation_v1,
    private.sync_player_character_tags_from_sheet_v1, private.derive_player_character_tags_v1,
    private.player_character_tag_slug_v1;
  DELETE FROM public.character_option_catalog WHERE id IN
    ('00000000-0000-0000-0000-000000009153','00000000-0000-0000-0000-000000009154');
  ALTER TABLE public.character_option_catalog DROP option_key, DROP category, DROP description,
    DROP prerequisite_text, DROP tags, DROP raw_payload, DROP created_at, DROP updated_at;
  ALTER TABLE public.character_progression DROP subclass_name, DROP subclass_source;
  ALTER TABLE public.spells_catalog DROP ritual, DROP damage_types, DROP damage_dice,
    DROP school, DROP school_code, DROP casting_time;
`;

// Execute the pinned original assertions with the existing loopback GoTrue clients.
export async function witness({section,sql,q,owner,rival,ok,guarded,data,rows,requests,marketDraft,marketMerchant,marketStock,id}) {
  const state=()=>data()+sql("SELECT jsonb_build_array("+[
    "character_option_grants","character_class_option_grant_instances","class_feature_option_catalog",
    "character_option_visibility","class_feature_catalog"
  ].map(t=>rows("public."+t)).join(",")+")");
  const snapshot=sql("SELECT qty FROM public.character_stock WHERE id="+q(marketStock));
  // Reproduce J102's sold-out seed without another settlement.
  assert.equal(snapshot,"3");
  sql("UPDATE public.character_stock SET qty=0 WHERE id="+q(marketStock));
  const seen=new Set();
  async function invoke(client,payload,version) {
    guarded();
    const nonce=payload.creation_request_id;
    const immutable=seen.has(nonce)||[id(9513),id(9514)].includes(nonce);
    const prior=state();
    if(!seen.has(nonce)) requests.push(nonce);
    seen.add(nonce);
    const result=await client.rpc("create_player_character_v"+version,{
      p_payload:payload,p_spell_choices:[],...(version===3?{p_magic_selections:[]}:{})});
    if(immutable) assert.equal(state(),prior,"rollback or replay drift "+nonce);
    guarded();
    return result;
  }
  const body=section("const id=(n)=>","const wizard=")+
    section("const validAuthority=fighter","const verifiedAuthority=")+
    section("const mintedPayload=","const minted=pass")+
    section("const verifiedGrantPayload=","const verifiedGrantId=")+
    section("for(const [fn,expected] of [\n [\"materialize_player_forge_source_magic_v1","console.log(\"PASS LOCAL REAL GoTrue J00-J108");
  const fingerprint=(table,where)=>sql("SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM "+table+" t WHERE "+where);
  const [fighter,market]=await runInNewContext("(async()=>{"+body+"return [threeTriggerCharacter,sourceMarketCharacter]})()",{
    assert,sql,console,marketDraft,marketMerchant,marketStock,people:{PLAYER:owner},
    getStock:key=>sql("SELECT qty FROM public.character_stock WHERE id="+q(key)),
    call2:(client,payload)=>invoke(client,payload,2),v3market:p=>invoke(owner.client,p,3),
    pass:ok,rowFingerprint:fingerprint,grantFingerprint:key=>fingerprint("public.character_option_grant_instances","character_id="+q(key))
  });
  for(const key of [fighter,market]) {
    const where="character_id="+q(key);
    assert.equal(sql("SELECT created_by FROM public.character_progression WHERE "+where),owner.id);
    assert.equal(sql("SELECT creator_user_id FROM private.character_creator_attribution WHERE "+where),owner.id);
    const item=JSON.parse(sql("SELECT to_jsonb(i) FROM public.inventory_items i WHERE owner_id="+q(key)));
    assert.deepEqual([item.user_id,item.owner_type,item.quantity,item.item_id],[owner.id,"character",1,
      key===fighter?"training-dagger":"p13-extra-source-rope"]);
    const read=async a=>ok(await a.client.from("inventory_items").select("*").eq("id",item.id));
    assert.deepEqual(await read(owner),[item]);
    assert.deepEqual(await read(rival),[]);
    if(key===market) assert.equal(item.card_payload.purchase_price_gp,8);
    for(const table of ["character_option_grants","character_option_grant_instances"]) {
      assert.equal(sql("SELECT count(*) FROM public."+table+" WHERE "+where),key===fighter?"1":"0");
      if(key===fighter) assert.equal(sql("SELECT granted_by FROM public."+table+" WHERE "+where+" AND option_id="+q(id(9154))),owner.id);
      assert.equal(sql("SELECT has_table_privilege('authenticated','public."+table+"','SELECT,INSERT,UPDATE,DELETE')"),"f");
    }
  }
  assert.equal(sql(`SELECT count(*) FROM public.character_option_grant_instances WHERE character_id=${q(fighter)}
    AND option_name='Lucky' AND option_source='XPHB' AND option_type='feat' AND instance_key='origin-lucky-1'
    AND acquisition_owner_type='background' AND acquisition_owner_key='soldier-xphb'
    AND acquisition_label='Soldier background' AND acquisition_level=1 AND NOT repeatable`),"1");
  guarded();
  console.log("PASS C33-J103-ACCESS exact Lucky grants, creator, independent owner and foreign inventory reads, grant ACLs");
}
