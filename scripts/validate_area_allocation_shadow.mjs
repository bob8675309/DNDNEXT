import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {P1_SYNTHETIC_RECIPES} from "./fixtures/spell_recipe_p1_examples.mjs";
import {shadowDirectionalOrChosenArea as area,shadowAutoHitAllocation as darts} from "./lib/areaAllocationShadow.mjs";
const pins={
  "utils/encounterHex.js": "4b806f55036410cb0da190af24d7ba25e5934f50",
  "scripts/lib/areaSaveShadow.mjs": "22b62bd264a4fbc244d871f1e0f792fa67324339",
  "scripts/lib/repeatShadow.mjs": "d1136d75e253433dd528d9c52f0dcc745ff826f1",
  "scripts/fixtures/spell_recipe_p1_examples.mjs": "7f17794e64ed4e7fad868dbfdc6f22598d93cf2c",
  "utils/spellRecipes/validateSpellRecipe.mjs": "7946af0e8aafca8ea15f5a0c08c8ae715b91ea39",
  "utils/spellRecipes/preflightSpellRecipe.mjs": "67293267ea85196642e81b0e0e7bba2760620c0c",
  "sql/20260729_02_tactical_word_of_radiance.sql": "bfd3cf798b46f35f5423925a5b1cd72f3dd89029",
  "sql/20260730_05_tactical_magic_missile.sql": "bb596f17b649fba4c67f63a60a99a93b7f3e1a08",
  "sql/20260730_06_tactical_burning_hands.sql": "49ff30e0941e866b4c7082f57867fca5f470467e",
  "sql/20260730_07_tactical_lightning_bolt.sql": "b942f140de672d80ce5551e3b3a1142fd6bed986",
  "sql/20260727_10_reaction_opportunity_windows.sql": "fe8f812d0a8f3bb11b9dfc22a239a2e2124aa18b"
};
for(const [path,sha] of Object.entries(pins)){
 const bytes=readFileSync(new URL("../"+path,import.meta.url));
 assert.equal(createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex"),sha,path);
}
const recipe=key=>structuredClone(P1_SYNTHETIC_RECIPES.find(r=>r.spell.key===key+"|XPHB"));
const scaled=(key,base,min)=>{
 const r=recipe(key);
 for(const n of r.steps.filter(n=>n.op==="damage"))
   n.dice.quantity={kind:"slot-level",base,atSlotLevel:min,perSlotLevel:1,maximum:base+9-min};
 return r;
};
const burn=scaled("burning-hands",3,1), lightning=scaled("lightning-bolt",8,3);
const word=recipe("word-of-radiance"), missile=recipe("magic-missile");
const p=(id,q,r,flags={})=>({id,q,r,los:true,reveal:true,defeated:false,conditioned:false,hiddenSaveModifier:false,coverBonus:0,...flags});
const actor=p("caster",0,0);
const input=(members,flags={})=>({participants:[actor,...members],mapRadius:30,caster:"caster",
 direction:0,saveDC:12,saveFaces:new Map(members.filter(x=>x.los).map(x=>[x.id,10])),
 saveBonuses:new Map(members.filter(x=>x.los).map(x=>[x.id,0])),damageFaces:[3,3,3],slotLevel:1,...flags});
let positives=0, negatives=0;
const check=(f)=>{f();positives++;};
const reject=f=>{assert.throws(f);negatives++;};
const row=(id,success,rawDamage)=>({id,success,rawDamage});
const dirs=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
// Independent explicit cone cell tables: six directions, exact membership,
// translation and map-edge filtering. No expected values from implementation.
const cones=[
 [[1,0],[2,0],[2,-1],[1,1],[3,0],[3,-1],[2,1]],
 [[1,-1],[2,-2],[1,-2],[2,-1],[3,-3],[2,-3],[3,-2]],
 [[0,-1],[0,-2],[-1,-1],[1,-2],[0,-3],[-1,-2],[1,-3]],
 [[-1,0],[-2,0],[-2,1],[-1,-1],[-3,0],[-3,1],[-2,-1]],
 [[-1,1],[-2,2],[-1,2],[-2,1],[-3,3],[-2,3],[-3,2]],
 [[0,1],[0,2],[1,1],[-1,2],[0,3],[1,2],[-1,3]]
];
for(let d=0;d<6;d++){
 const origin=p("caster",2,1);
 for(const [r,offsets] of [[burn,cones[d]],[lightning,Array.from({length:20},(_,i)=>dirs[d].map(n=>n*(i+1)))]])check(()=>{
  const expected=offsets.map(([q,r],i)=>p("m"+i,q+2,r+1));
  const outsider=p("outside",-25,0);
  const data=input(expected,{participants:[origin,...expected,outsider],direction:d,
    damageFaces:Array(r===burn?3:8).fill(1),slotLevel:r===burn?1:3});
  assert.deepEqual(area(r,data).internal.map(x=>x.id),expected.map(x=>x.id));
 });
}
check(()=>{
 const a=p("a",1,0), b=p("b",2,0,{coverBonus:2}), c=p("c",2,-1,{coverBonus:5}),
 hidden=p("secret",1,1,{reveal:false}), blocked=p("blocked",3,0,{los:false});
 const out=area(burn,input([a,b,c,hidden,blocked],{saveFaces:new Map([["a",10],["b",10],["c",7],["secret",1]])}));
 assert.deepEqual(out.internal,[row("a",false,9),row("b",true,4),row("c",true,4),row("secret",false,9)]);
 assert.deepEqual(out.visible,out.internal.slice(0,3));
 assert.ok(!JSON.stringify(out.visible).includes("secret"));
});
check(()=>assert.deepEqual(area(burn,input([],{mapRadius:0})),{internal:[],visible:[]}));
check(()=>{
 const data=input([p("a",1,0)],{mapRadius:1});
 const before=structuredClone(data);
 assert.deepEqual(area(burn,data).internal,[row("a",false,9)]);
 assert.deepEqual(data,before);
});
reject(()=>area(burn,input(Array.from({length:21},(_,i)=>p("many"+i,1,0)))));
reject(()=>area(burn,input([p("invalid",31,0)])));

for(const [r,min,base] of [[burn,1,3],[lightning,3,8]])for(let slot=min;slot<=9;slot++)check(()=>{
 const count=base+slot-min;
 assert.deepEqual(area(r,input([p("a",1,0)],{slotLevel:slot,damageFaces:Array(count).fill(6)})).internal,[row("a",false,count*6)]);
});
for(const [lvl,count] of [[1,1],[5,2],[11,3],[17,4],[20,4]])check(()=>{
 const a=p("a",1,0,{coverBonus:5}), b=p("b",0,1), hidden=p("secret",1,-1,{reveal:false});
 const data=input([a,b,hidden],{direction:undefined,selectedIds:["a","caster"],classLevel:lvl,
  saveFaces:new Map([["a",11],["caster",12]]),saveBonuses:new Map([["a",0],["caster",0]]),damageFaces:Array(count).fill(6)});
 assert.deepEqual(area(word,data).visible,[row("a",false,count*6),row("caster",true,0)]);
});
for(const transform of [
 x=>({...x,direction:6}),x=>({...x,selectedIds:["a"]}),
 x=>({...x,damageFaces:[1,2]}),x=>({...x,damageFaces:[1,2,3,4]}),
 x=>({...x,damageFaces:[1,2,7]}),x=>({...x,saveFaces:new Map([["wrong",10]])}),
 x=>({...x,saveBonuses:new Map([["a",0],["extra",0]])}),
 x=>({...x,participants:[...x.participants,p("a",2,0)]}),
 x=>({...x,participants:[...x.participants,p("far",-20,0,{conditioned:true})]}),
 x=>({...x,participants:[...x.participants,p("far",-20,0,{defeated:true})]}),
 x=>({...x,participants:[...x.participants,p("far",-20,0,{hiddenSaveModifier:true})]}),
 x=>({...x,slotLevel:10})
])reject(()=>area(burn,transform(input([p("a",1,0)]))));
const selected=input([p("a",1,0),p("far",2,0),p("hidden",0,1,{reveal:false}),p("blocked",1,-1,{los:false})],
 {direction:undefined,selectedIds:["a"],classLevel:1,damageFaces:[6],saveFaces:new Map([["a",10]]),saveBonuses:new Map([["a",0]])});
check(()=>assert.deepEqual(area(word,{...selected,classLevel:1,characterLevel:17}).internal,[row("a",false,6)]));
reject(()=>area(word,{...selected,classLevel:undefined,characterLevel:17}));
for(const ids of [[],["a","a"],["far"],["hidden"],["blocked"],["missing"]])reject(()=>area(word,{...selected,selectedIds:ids}));
for(let slot=1;slot<=9;slot++)check(()=>{
 const count=slot+2, faces=Array.from({length:count},(_,i)=>[i%4+1]);
 assert.deepEqual(darts(missile,input([p("a",24,0),p("b",1,0)],{slotLevel:slot,reactionDisposition:"clear",
 allocations:[{id:"a",quantity:count-1},{id:"b",quantity:1}],damageFaces:faces})),
 faces.map(([face],i)=>({index:i,target:i===count-1?"b":"a",rawDamage:face+1})));
});
const auto=input([p("a",24,0),p("far",25,0),p("hidden",1,0,{reveal:false}),p("blocked",2,0,{los:false}),p("dead",3,0,{defeated:true})],
 {reactionDisposition:"clear",allocations:[{id:"a",quantity:3}],damageFaces:[[1],[2],[4]]});
for(const allocations of [[{id:"a",quantity:2}],[{id:"a",quantity:4}],[{id:"a",quantity:1},{id:"a",quantity:2}],
 ...["far","hidden","blocked","dead","missing"].map(id=>[{id,quantity:3}]),[{id:"a",quantity:0}],[{id:"a",quantity:2.5}]])
 reject(()=>darts(missile,{...auto,allocations}));
for(const damageFaces of [[[1],[2]],[[1],[2],[4],[1]],[[1],[2],[5]],[[1,2],[2],[4]]])reject(()=>darts(missile,{...auto,damageFaces}));
reject(()=>darts(missile,{...auto,d20:[1,1,1]}));
for(const status of ["pending","interrupted",undefined]){
 let touched=false;
 reject(()=>darts(missile,{...auto,reactionDisposition:status,get damageFaces(){touched=true;return [];}}));
 assert.equal(touched,false);
}
for(const [r,change,fn,data] of [
 [burn,r=>r.steps.find(n=>n.id==="half").rollGroup="other",area,input([p("a",1,0)])],
 [word,r=>r.steps.find(n=>n.op==="save").ability="dex",area,selected],
 [missile,r=>r.steps.find(n=>n.op==="damage").dice.rollScope="once-per-cast",darts,auto]
])reject(()=>{const m=structuredClone(r);change(m);fn(m,data);});
console.log("PASS directional/chosen area and auto-hit allocation:",positives,"positive cases,",negatives,"negative controls;",Object.keys(pins).length,"source pins");
