import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolveVitalityAmountShadow as amount, projectVitalityShadow as project } from './lib/vitalityShadow.mjs';
import { advanceBoundary } from './lib/timedEffectShadow.mjs';
import { preflightSpellRecipe } from '../utils/spellRecipes/preflightSpellRecipe.mjs';
import { P1_SYNTHETIC_RECIPES } from './fixtures/spell_recipe_p1_examples.mjs';

const pins={
  "sql/20260727_11_generic_effects_conditions.sql": "d77d8911bea3994572f5ea7f5066559f68dd2e0b",
  "sql/20260727_13_tactical_spell_casting_slice.sql": "7d9add0665f35a7db91c8d5508346e5d37dc1dbc",
  "sql/20260728_03_tactical_false_life.sql": "8be9681426ee6cc0d761e6c8cc6e772eadfa2568",
  "sql/20260728_07_tactical_chill_touch.sql": "dee0539d8f5401af0ed8cdb08891a1db135db1cb",
  "sql/20260730_03_tactical_healing_word.sql": "9493093d49324b51557214efd29f6732c3b0d625",
  "sql/20261016_07_equipped_item_damage_mitigation.sql": "5df4e86b5cd40f7dacc7ec7bf5d95cfecdf4d54a",
  "sql/20261016_08_resistance_before_flat_reduction.sql": "d172f2c924c5bfdbf3c4f7f3d660c441e6eda90b",
  "scripts/fixtures/spell_recipe_p1_examples.mjs": "7f17794e64ed4e7fad868dbfdc6f22598d93cf2c",
  "utils/spellRecipes/validateSpellRecipe.mjs": "7946af0e8aafca8ea15f5a0c08c8ae715b91ea39",
  "utils/spellRecipes/preflightSpellRecipe.mjs": "67293267ea85196642e81b0e0e7bba2760620c0c",
  "scripts/lib/timedEffectShadow.mjs": "b70dbd7411090ba54745e2cc8795bec9b0177a6e"
};
for(const [path,sha] of Object.entries(pins))
  assert.equal(execFileSync('git',['hash-object',path],{encoding:'utf8'}).trim(),sha,path);
const read=path=>readFileSync(path,'utf8');
const healSQL=read('sql/20260728_07_tactical_chill_touch.sql');
const cureSQL=read('sql/20260727_13_tactical_spell_casting_slice.sql');
const wordSQL=read('sql/20260730_03_tactical_healing_word.sql');
const falseLifeSQL=read('sql/20260728_03_tactical_false_life.sql');
const generic=read('sql/20260727_11_generic_effects_conditions.sql');
const mitigation=read('sql/20261016_07_equipped_item_damage_mitigation.sql');
const damageSQL=read('sql/20261016_08_resistance_before_flat_reduction.sql');
const includes=(s,...tokens)=>tokens.forEach(t=>assert.ok(s.includes(t),t));
includes(cureSQL,"elsif v_key='cure-wounds|xphb' then",'v_dice_count:=2*p_slot_level','v_die_size:=8','v_heal_total:=greatest(0,v_heal_roll+v_cast_mod)','public.encounter_apply_healing_internal_v1(v_t.id,v_heal_total)');
includes(wordSQL,'v_dice_count:=2*p_slot_level','floor(random()*4)','v_heal_total:=greatest(0,v_heal_roll+v_cast_mod)','public.encounter_apply_healing_internal_v1(v_t.id,v_heal_total)');
includes(falseLifeSQL,'v_roll:=(floor(random()*4)::integer+1)+(floor(random()*4)::integer+1)','v_base_temp_hp:=v_roll+4','v_upcast_bonus:=5*(p_slot_level-1)','if coalesce(v_c.temp_hp,0)>0 then','False Life with existing Temporary HP remains GM-assisted','set temp_hp=v_temp_hp_granted');
includes(generic,'public.encounter_apply_healing_internal_v1(v_t.id,greatest(0,(v_healing_spec->>\'amount\')::integer))','new.current_hp:=new.max_hp');
includes(healSQL,"e.effect_key='chill_touch_no_healing'",'e.remaining_target_turn_starts>0','v_after:=least(v_max,v_before+p_amount)','set current_hp=v_after,is_defeated=false','revoke all on function public.encounter_apply_healing_internal_v1(uuid,integer) from public, anon, authenticated');
includes(mitigation,'v_flat_reduction := greatest(v_flat_reduction, v_reduction)');
const order=['IF v_imm THEN','v_adjusted := floor(v_adjusted/2.0)::integer','v_adjusted := greatest(0,v_adjusted-v_flat_reduction)','v_adjusted := v_adjusted*2','IF v_temp >= v_adjusted THEN','v_hp := greatest(0,v_hp-(v_adjusted-v_temp))'];
let last=-1;
for(const marker of order) {const pos=damageSQL.indexOf(marker,last+1);assert(pos>last,marker);last=pos}
includes(damageSQL,'OR v_equipment_res','FROM public, anon, authenticated');
console.log('PASS pinned original vitality consumers, authority boundaries and corrected resistance-before-flat source sequence');

const word=P1_SYNTHETIC_RECIPES.find(r=>r.spell.key==='healing-word|XPHB');
assert.equal(preflightSpellRecipe(word).ok,true);
assert.deepEqual(word.steps[0].dice.quantity,{kind:'fixed',value:2});
assert.equal(word.steps[0].flatBonus,undefined);
const tempNode=structuredClone(word);tempNode.steps[0].op='grant-temp-hp';
assert.equal(preflightSpellRecipe(tempNode).ok,false);
console.log('PASS unchanged P1 incomplete Healing Word and unsupported temp-HP node remain non-promotable');

const healFormula=(sides)=>({kind:'heal',baseSlot:1,baseDice:2,perSlotDice:2,sides,flatBonus:0,perSlotBonus:0,modifier:'casting'});
const tempFormula={kind:'grant-temp-hp',baseSlot:1,baseDice:2,perSlotDice:0,sides:4,flatBonus:4,perSlotBonus:5,modifier:'none'};
for(let slotLevel=1;slotLevel<=9;slotLevel++){
  for(const sides of [4,8]){
    for(const face of [1,sides]){
      const n=2*slotLevel;
      assert.deepEqual(amount(healFormula(sides),{slotLevel,castingModifier:3},Array(n).fill(face)),{kind:'heal',roll:n*face,modifier:3,bonus:0,amount:n*face+3});
    }
  }
  assert.equal(amount(tempFormula,{slotLevel,castingModifier:null},[1,4]).amount,9+5*(slotLevel-1));
}
assert.equal(amount(healFormula(4),{slotLevel:1,castingModifier:-5},[1,1]).amount,0);
assert.equal(amount(healFormula(8),{slotLevel:1,castingModifier:-1},[1,1]).amount,1);
for(const [formula,context,faces] of [
  [healFormula(4),{slotLevel:1,castingModifier:null},[1,2]],
  [healFormula(4),{slotLevel:0,castingModifier:3},[1,2]],
  [healFormula(4),{slotLevel:10,castingModifier:3},[1,2]],
  [healFormula(4),{slotLevel:2,castingModifier:3},[1,2]],
  [healFormula(4),{slotLevel:1,castingModifier:3},[1,2,3]],
  [healFormula(4),{slotLevel:1,castingModifier:3},[1,5]],
  [healFormula(4),{slotLevel:1,castingModifier:3},[1,,]],
  [healFormula(4),{slotLevel:1,castingModifier:99},[1,2]],
  [{...healFormula(4),perSlotDice:40},{slotLevel:1,castingModifier:3},[1,2]],
  [tempFormula,{slotLevel:1,castingModifier:0},[1,2]],
  [{...tempFormula,extra:true},{slotLevel:1,castingModifier:null},[1,2]],
])assert.throws(()=>amount(formula,context,faces),assert.AssertionError);
console.log('PASS common amount formulas: all nine slot levels, positive/negative fixture modifiers, clamping, temp HP scaling and strict controlled dice');

const s={id:'T',hp:6,maxHp:20,tempHp:3,defeated:false};
const zero={...s,hp:0,defeated:true};
const lock={source:'C',bearer:'T',key:'chill_touch_no_healing',kind:'healingBlock',expiryActor:'source',phase:'end',remaining:1};
const heal=(target,n,effects=[])=>project(target,{kind:'heal',amount:n},effects);
const temp=(target,n,choice,effects=[])=>project(target,{kind:'grant-temp-hp',amount:n,choice},effects);
const m={damageType:'fire',resistant:false,equipmentResistance:false,immune:false,vulnerable:false,flatReduction:0};
const damage=(target,n,mitigation={})=>project(target,{kind:'damage',amount:n,damageType:'fire',mitigation:{...m,...mitigation}});
assert.deepEqual(heal(s,99),{state:{...s,hp:20},result:{kind:'heal',requested:99,applied:14,blocked:false}});
assert.equal(heal({...s,hp:20},5).result.applied,0);
assert.deepEqual(heal(zero,5).state,{...zero,hp:5,defeated:false});
assert.deepEqual(heal(zero,0).state,zero);
assert.deepEqual(heal(zero,7,[lock]).state,zero);
assert.equal(heal(s,7,[lock]).result.blocked,true);
assert.deepEqual(heal(s,7,[{...lock,bearer:'OTHER'}]).state,{...s,hp:13});
for(const [actor,phase] of [['T','end'],['C','start']])
  assert.equal(heal(s,7,advanceBoundary([lock],actor,phase)).result.blocked,true);
assert.equal(heal(s,7,advanceBoundary([lock],'C','end')).state.hp,13);
console.log('PASS capped healing, zero-HP recovery only on positive healing, lock ownership and source-end expiry');
console.log('Expected source discrepancy: unblocked SQL zero healing writes is_defeated=false; shadow does not revive zero HP. Fix requires separate authority review.');

assert.deepEqual(temp({...s,tempHp:0},8,null,[lock]).state,{...s,tempHp:8});
assert.deepEqual(temp(s,2,'keep').state,s);
assert.deepEqual(temp(s,2,'replace').state,{...s,tempHp:2});
assert.deepEqual(temp(s,9,'replace').state,{...s,tempHp:9});
assert.deepEqual(temp(zero,9,'replace').state,{...zero,tempHp:9});
assert.throws(()=>temp(s,8,null),/explicit fixture choice/);
assert.throws(()=>temp({...s,tempHp:0},8,'replace'),/explicit fixture choice/);
console.log('PASS temporary HP distinct from healing, nonadditive keep/replace; legacy occupied-HP route remains GM-assisted');

assert.deepEqual(damage(s,30,{equipmentResistance:true,flatReduction:10}).result,{kind:'damage',damageType:'fire',raw:30,afterResistance:15,flatApplied:10,afterFlat:5,damage:5,tempAbsorbed:3,hpLost:2,overkill:0});
assert.deepEqual(damage(s,30,{equipmentResistance:true,flatReduction:10}).state,{...s,hp:4,tempHp:0});
assert.equal(damage(s,31,{resistant:true,equipmentResistance:true,flatReduction:10}).result.damage,5);
assert.equal(damage(s,31,{resistant:true,flatReduction:10,vulnerable:true}).result.damage,10);
assert.equal(damage(s,31,{resistant:true,flatReduction:100}).result.damage,0);
assert.equal(damage(s,31,{immune:true,resistant:true,vulnerable:true,flatReduction:10}).result.damage,0);
assert.deepEqual(damage(s,2).state,{...s,tempHp:1});
assert.deepEqual(damage(s,3).state,{...s,tempHp:0});
assert.deepEqual(damage(s,30).state,{...s,hp:0,tempHp:0,defeated:true});
assert.equal(damage(s,30).result.overkill,21);
const first=damage(s,5).state;
const second=damage(first,4).state;
assert.equal(second.hp,0);assert.equal(second.defeated,true);
assert.deepEqual(heal(second,4).state,{...s,hp:4,tempHp:0});
for(const [state,op,effects] of [
  [{...s,hp:21},{kind:'heal',amount:1},[]],
  [{...s,defeated:true},{kind:'heal',amount:1},[]],
  [s,{kind:'heal',amount:-1},[]],
  [s,{kind:'heal',amount:1.5},[]],
  [s,{kind:'heal',amount:1,source:'foreign'},[]],
  [s,{kind:'grant-temp-hp',amount:1,choice:'add'},[]],
  [s,{kind:'damage',amount:1,damageType:'fire',mitigation:{...m,damageType:'cold'}},[]],
  [s,{kind:'damage',amount:1,damageType:'fire',mitigation:{...m,flatReduction:-1}},[]],
  [s,{kind:'heal',amount:1},[lock,lock]],
])assert.throws(()=>project(state,op,effects),assert.AssertionError);
assert.deepEqual(s,{id:'T',hp:6,maxHp:20,tempHp:3,defeated:false});
assert.deepEqual(lock,{source:'C',bearer:'T',key:'chill_touch_no_healing',kind:'healingBlock',expiryActor:'source',phase:'end',remaining:1});
console.log('PASS typed mitigation order, equipment resistance union, immunity, vulnerability, depletion/overkill and repeated damage with immutable fixture state');
