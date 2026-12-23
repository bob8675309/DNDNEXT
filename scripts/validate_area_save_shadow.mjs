import assert from "node:assert/strict";
import { P1_SYNTHETIC_RECIPES } from "./fixtures/spell_recipe_p1_examples.mjs";
import { shadowSphere2024, sphereMembers } from "./lib/areaSaveShadow.mjs";

const recipe = name => P1_SYNTHETIC_RECIPES.find(r => r.spell.key === name+"|XPHB");
const hex = (q,r) => ({q,r});
const creature = (id,q,r,eligible = true) => ({id,q,r,eligible});
const participants = [creature("C",-1,1),creature("D",1,1),creature("A",0,0),
  creature("B",1,-1),creature("covered",0,1,false)];
const input = {
  participants, point:hex(0,0), caster:hex(-12,0), mapRadius:20, characterLevel:5,
  saveDC:14, saveFaces:new Map([["A",12],["B",12],["C",7]]),
  saveBonuses:new Map([["A",2],["B",1],["C",0]]), damageFaces:[[2,5]],
};
let draws = 0;
const faces = new Proxy(input.damageFaces,{get(array,key) {
  if (key === "0") draws++;
  return Reflect.get(array,key);
}});
const acid = recipe("acid-splash");
const pointTrace = shadowSphere2024(acid,{...input,damageFaces:faces});
assert.deepEqual(pointTrace.saves.map(s => [s.id,s.success,s.damage]),
  [["A",true,0],["B",false,7],["C",false,7]]);
assert.equal(draws,1);
assert.deepEqual(shadowSphere2024(acid,input),pointTrace);
assert.deepEqual(sphereMembers(hex(0,0),5,participants,20),["A","B","C"]);
assert.throws(() => shadowSphere2024(acid,{...input,caster:hex(-13,0)}));
assert.throws(() => shadowSphere2024(acid,{...input,primary:"A"}));
assert.throws(() => shadowSphere2024(acid,{...input,targets:["A"]}));
assert.throws(() => shadowSphere2024(acid,{...input,point:hex(21,0)}));
assert.throws(() => shadowSphere2024(acid,{...input,point:hex(0.5,0)}));
assert.throws(() => shadowSphere2024(acid,{...input,saveFaces:new Map([["A",12]])}));
assert.throws(() => shadowSphere2024(acid,{...input,
  saveFaces:new Map([["A",12],["B",0],["C",7]])}));
assert.throws(() => sphereMembers(hex(0,0),5,[participants[0],participants[0]],20));
assert.throws(() => sphereMembers(hex(0,0),5,Array(257).fill(participants[0]),20));
assert.deepEqual(shadowSphere2024(acid,{...input,participants:[],saveFaces:new Map(),
  saveBonuses:new Map(),damageFaces:[]}).saves,[]);
assert.ok(shadowSphere2024(acid,{...input,saveDC:1,damageFaces:[]}).saves.every(s => s.damage === 0));

const knife = recipe("ice-knife");
const impact = {...input,point:undefined,caster:hex(-4,0),primary:"A"};
for (const hit of [true,false]) assert.deepEqual(shadowSphere2024(knife,{...impact,hit}),pointTrace);
assert.throws(() => shadowSphere2024(knife,{...impact,hit:false,primary:"missing"}));
assert.throws(() => shadowSphere2024(knife,{...impact,hit:false,primary:"covered"}));
assert.throws(() => shadowSphere2024(knife,{...impact,hit:true,point:hex(0,0)}));

// The existing half-on-save sphere uses the same raw roll on both branches.
const fireball = recipe("fireball");
const half = shadowSphere2024(fireball,{...input,participants:participants.filter(p => p.id !== "D"),
  damageFaces:[[2,2,2,2,2,2,2,3]]});
assert.deepEqual(half.saves.map(s => s.damage),[8,17,17]);
console.log("PASS area shadow: point and hit/miss impact, automatic hex membership, independent saves, shared roll, full/half/zero, boundaries and empty areas");
