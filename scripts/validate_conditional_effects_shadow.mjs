import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {projectHpConditionalSave as hp,selectDamageType as choose,projectBoundedExtraDice as extras,projectBoundedRebound as rebound} from "./lib/conditionalEffectsShadow.mjs";
const pins={
  "utils/encounterHex.js": "4b806f55036410cb0da190af24d7ba25e5934f50",
  "sql/20260728_01_tactical_toll_the_dead.sql": "49ce06f1f907c081a0e6e595480dddc2dea46258",
  "docs/Tactical_Encounter_Phase1K_Toll_the_Dead_Status.md": "7e12d7f147cddda0833edcaf72f79c85cdd1dcf2",
  "scripts/validate_tactical_toll_the_dead.mjs": "05af43b3b476b98563aa4c3a1fcf7661a32f25cb",
  "utils/tacticalSpellMechanicsReview.mjs": "dd4bf8c2b67fab7fcfbd19c0e8ea4bd733a8f2a9",
  "docs/Tactical_Spell_Mechanics_Review_2026-10-31.md": "f23c840aded6f5230c2d8bb5afa810d925dac947",
  "scripts/data/spell_mechanics_coverage.json": "f3a9396d303ad4fb17772c644b10fe793fa50567",
  "utils/spellRecipes/validateSpellRecipe.mjs": "7946af0e8aafca8ea15f5a0c08c8ae715b91ea39",
  "utils/spellRecipes/preflightSpellRecipe.mjs": "67293267ea85196642e81b0e0e7bba2760620c0c"
};
for(const [path,sha] of Object.entries(pins)){
 const bytes=readFileSync(new URL("../"+path,import.meta.url));
 assert.equal(createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex"),sha,path);
}
let positive=0,negative=0;
const check=f=>{f();positive++;};
const reject=f=>{assert.throws(f);negative++;};
const policy={predicate:"missing-hp",fullSides:8,woundedSides:12,damageType:"necrotic"};
const save=(patch={})=>({target:{maxHp:20,currentHp:20},classLevel:1,saveFace:10,saveBonus:1,saveDC:12,damageFaces:[8],...patch});
for(const [classLevel,count] of [[1,1],[4,1],[5,2],[10,2],[11,3],[16,3],[17,4],[20,4]])for(const wounded of [false,true])check(()=>{
 const sides=wounded?12:8;
 const data=save({classLevel,target:{maxHp:20,currentHp:wounded?19:20},damageFaces:Array(count).fill(sides)});
 const before=structuredClone(data);
 assert.deepEqual(hp(policy,data),{wounded,success:false,count,sides,damageType:"necrotic",rawDamage:count*sides});
 assert.deepEqual(data,before);
});
for(const target of [{maxHp:20,currentHp:20},{maxHp:20,currentHp:1}])check(()=>{
 assert.equal(hp(policy,save({target,saveFace:12,damageFaces:[]})).rawDamage,0);
});
check(()=>assert.equal(hp(policy,save({classLevel:1,characterLevel:20})).count,1));
for(const patch of [
 {target:{maxHp:20,currentHp:0}},{target:{maxHp:20,currentHp:21}},{target:{maxHp:0,currentHp:0}},
 {target:{maxHp:20,currentHp:20,tempHp:4}},{classLevel:0},{classLevel:21},{saveFace:0},{saveFace:21},
 {saveFace:20,damageFaces:[1]},{damageFaces:[]},{damageFaces:[9]},{damageFaces:[0]},{damageFaces:[1,2]}
])reject(()=>hp(policy,save(patch)));
reject(()=>hp(policy,save({damageFaces:Array(1)})));
reject(()=>hp({...policy,predicate:"arbitrary-js"},save()));
reject(()=>hp({...policy,damageType:"untyped"},save()));

const allowed=["acid","fire","cold"];
for(const type of allowed)check(()=>assert.equal(choose(allowed,type),type));
for(const [a,t] of [[allowed,"force"],[allowed,"Fire"],[[],"fire"],[["fire","fire"],"fire"],[["fire","unknown"],"fire"],[["fire"],["fire"]]])reject(()=>choose(a,t));

reject(()=>choose(Array(1),undefined));
const exp={sides:6,baseCount:3,maxExtra:4,trigger:"maximum-face"};
const e=(baseFaces,extraFaces)=>({baseFaces,extraFaces,allowedDamageTypes:allowed,requestedDamageType:"fire"});
for(const [base,extra,total,capped] of [
 [[1,2,3],[],6,false],[[6,2,3],[1],12,false],
 [[6,6,1],[2,3],18,false],[[6,6,1],[6,2,6,6],33,true],
 [[6,6,6],[1,2,3],24,false],[[6,1,1],[6,6,6,6],32,true]
])check(()=>{
 const data=e(base,extra),before=structuredClone(data);
 assert.deepEqual(extras(exp,data),{damageType:"fire",base,extra,rawDamage:total,capReached:capped});
 assert.deepEqual(data,before);
});
check(()=>assert.equal(extras({...exp,maxExtra:0},e([6,2,3],[])).capReached,true));
check(()=>assert.equal(extras({...exp,baseCount:32,maxExtra:32},e(Array(32).fill(6),Array(32).fill(6))).rawDamage,384));
for(const [base,extra] of [[[6,1,1],[]],[[1,2,3],[1]],[[6,1,1],[1,2]],[[6,1,1],[7]],[[6,1,1],[0]],[[6,1],[1]],[[7,1,1],[]],[[6,1,1],[6,6,6,6,6]]])reject(()=>extras(exp,e(base,extra)));
for(const change of [{maxExtra:33},{baseCount:0},{sides:7},{trigger:"eval"},{arbitrary:true}])reject(()=>extras({...exp,...change},e([1,2,3],[])));
reject(()=>extras(exp,{...e([1,2,3],[]),requestedDamageType:"force"}));

const cp={trigger:"matching-faces-on-hit",sides:8,diceCount:3,maxRebounds:2,rangeFeet:30};
const participant=(id,q,r,eligible=true)=>({id,q,r,eligible});
const roster=[participant("a",0,0),participant("b",6,0),participant("c",12,0),participant("forbidden",1,0,false),participant("outside",30,0)];
const strike=(target,faces=[2,2,3],hit=true)=>({target,hit,faces});
const chain=(strikes,stop=false,participants=roster)=>({initialTarget:"a",strikes,stop,participants,allowedDamageTypes:allowed,requestedDamageType:"cold"});
for(const [strikes,stop,reason] of [
 [[strike("a",[1,2,3])],false,"no-trigger"],[[strike("a",[],false)],false,"no-trigger"],
 [[strike("a")],true,"chosen-stop"],[[strike("a"),strike("b",[3,3,6])],true,"chosen-stop"],
 [[strike("a"),strike("b"),strike("c")],false,"cap"],
 [[strike("a"),strike("b",[],false)],false,"no-trigger"]
])check(()=>{
 const data=chain(strikes,stop),before=structuredClone(data);
 const result=rebound(cp,data);
 assert.equal(result.stopReason,reason);assert.equal(result.damageType,"cold");
 assert.deepEqual(result.rows.map(x=>x.target),strikes.map(x=>x.target));
 assert.deepEqual(result.rows.map(x=>x.rawDamage),strikes.map(s=>s.faces.reduce((a,b)=>a+b,0)));
 assert.deepEqual(data,before);
});
check(()=>assert.equal(rebound(cp,chain([strike("a")],false,[roster[0],roster[3],roster[4]])).stopReason,"no-eligible-target"));
check(()=>assert.equal(rebound({...cp,maxRebounds:0},chain([strike("a")])).stopReason,"cap"));
for(const data of [
 chain([strike("a")]),chain([strike("a",[1,2,3])],true),chain([strike("a",[1,2,3]),strike("b")]),
 chain([strike("a",[],false),strike("b")]),chain([strike("a",[],false),strike("b")],true),chain([strike("a"),strike("a")]),chain([strike("a"),strike("a")],true),chain([strike("a"),strike("c")]),chain([strike("a"),strike("c")],true),
 chain([strike("a"),strike("outside")]),chain([strike("a"),strike("forbidden")]),chain([strike("a"),strike("missing")]),
 chain([strike("b")]),chain([strike("a",[1,2])]),chain([strike("a",[1,2,9])]),chain([strike("a",[1],false)]),
 chain([strike("a"),strike("b"),strike("c"),strike("outside")]),chain([],false),
 chain([strike("a")],true,[...roster,roster[0]]),{...chain([strike("a")],true),requestedDamageType:"force"}
])reject(()=>rebound(cp,data));
reject(()=>rebound({...cp,maxRebounds:17},chain([strike("a")],true)));
reject(()=>rebound({...cp,trigger:"arbitrary"},chain([strike("a")],true)));
console.log("PASS conditional effects shadow:",positive,"positive cases,",negative,"negative controls;",Object.keys(pins).length,"source pins");
