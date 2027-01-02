import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {catalogue} from './masterCatalogue.mjs';
import {craftingCrosswalk} from './craftingCatalogue.mjs';
const read = path => readFileSync(new URL('../../'+path,import.meta.url),'utf8');
const workspace=read('components/CraftingWorkspace.js');
const variantPacks=['magicvariants.json','magicvariants.hb-armor-shield.json','magicvariants.grim-hollow-pg24.json'].map(file=>{const p=JSON.parse(read('public/items/'+file));return {file,rows:p.variants??p};});
const alchemy=JSON.parse(read('public/items/alchemy-catalog.json'));
const input={workspace,variantPacks,alchemy};
const c=craftingCrosswalk(input), master=catalogue();
assert.deepEqual(master.crafting,c);
assert.equal(c.status,'research-only');assert.equal(c.executionSupported,false);
assert.deepEqual(c.summary,{variantProjections:{'physical-exclusion':4,'static-enchant-reference':73,'third-pack-reference':1},materialProfiles:48,qualityReferences:96,essenceReferences:30,virtualStockReferences:9,alchemyRoles:{'input-reference':231,'product-reference':114},alchemyKinds:{crafted_product:114,ingredient:162,modifier:69},sameNameCandidates:2,recipeCollisions:0,aliasConflicts:3});
assert.equal(c.sourceFingerprints.workspaceSha256,createHash('sha256').update(workspace).digest('hex'));
for(const p of variantPacks) assert.equal(c.sourceFingerprints.variantRowsSha256[p.file],createHash('sha256').update(JSON.stringify(p.rows)).digest('hex'));
assert.equal(c.variants.length,master.variants.length);
for(const v of c.variants){
 const p=variantPacks.find(p=>'public/items/'+p.file===v.source.file), raw=p.rows[v.source.index];
 const original=master.variants.find(r=>'public/items/'+r.file===v.source.file&&r.index===v.source.index);
 assert.equal(v.source.key,raw.key);assert.equal(v.name,raw.name);assert.equal(v.semanticStatus,'unreviewed');
 assert.equal(original.key,v.source.key);assert.deepEqual(v.appliesTo,raw.appliesTo);
 for(const field of ['requires','options','rarityByValue','rarityByValueOverrides','attunement','charges','recharge']) assert.deepEqual(v[field],raw[field]??null);
 assert.deepEqual(v.ruleFields,Object.keys(raw).sort());
 for(const [key,value] of Object.entries(v.optionMetadata)) assert.deepEqual(value,raw[key]);
 for(const [key,value] of Object.entries(v.originalProvenance)) assert.deepEqual(value,raw[key]);
 assert.equal(v.recipeId,v.projection==='static-enchant-reference'?`enchant:${raw.key}`:null);
}
assert.deepEqual(c.variants.filter(v=>v.projection==='physical-exclusion').map(v=>v.source.key).sort(),['adamantine','enhancement','mithral','silvered']);
assert.deepEqual(c.variants.filter(v=>v.projection==='third-pack-reference').map(v=>v.source.key),['hunters_armor_grim_hollow_pg24']);
assert.equal(c.materials.filter(m=>m.source.dragonIndex!==null).length,26);
assert.equal(c.materials.find(m=>m.name==='Adamantine Bar').sourceDcModifier,3);
const ironwood=c.materials.find(m=>m.name==='Ironwood Heartwood');assert.deepEqual(ironwood.allowedWeaponFamilies,['ranged','hafted','blunt']);
const dragon=c.materials.find(m=>m.name==='Amethyst Dragon Scale');assert.deepEqual(dragon.allowedItemKinds,['armor','shield']);assert.deepEqual(dragon.affinityTags,['force']);assert.equal(dragon.sourceDcModifier,5);
assert(c.materials.some(m=>m.name==='Ruidium Shard')); // retain even though runtime name filter conflicts
for(const m of c.materials){
 assert.equal(m.semanticStatus,'unreviewed');assert(!Object.hasOwn(m,'grade'));
 const q=c.materialQualities.filter(q=>q.materialRef===m.id);
 assert.deepEqual(q.map(q=>[q.qualityKey,q.sourceBonusPct]),[['normal',25],['hq',50]]);
}
for(const e of c.essences){
 assert.deepEqual(e.declaredRoles,['smithing-temper','alchemy-modifier']);
 assert.deepEqual([e.sourceDamagePct,e.sourceDcModifier],{mote:[25,2],shard:[50,4],core:[75,6]}[e.tier]);
}
assert(c.virtualStock.every(r=>r.role==='admin-test-reference'));
for(const r of c.alchemyReferences){
 const raw=alchemy.items[r.source.index], p=raw.payload.alchemy;
 assert.equal(r.source.key,raw.item_key);assert.equal(r.kind,p.kind);assert.equal(r.role,p.kind==='crafted_product'?'product-reference':'input-reference');
 assert.deepEqual(r.ruleFields,Object.keys(p).sort());assert.deepEqual(r.bonuses,p.bonuses??null);assert.deepEqual(r.brewTags,p.brewTags??null);
 for(const [key,value] of Object.entries(r.sourceMetadata)) assert.deepEqual(value,p[key]);
 if(r.role==='product-reference') assert.equal(r.slotType,null);
 else assert(['core','modifier'].includes(r.slotType));
}
assert.deepEqual(c.sameNameCandidates.map(x=>x.name).sort(),['alchemical salt','force shard']);
for(const candidate of c.sameNameCandidates) assert.equal(new Set(candidate.refs).size,2);
assert.deepEqual(c.aliasConflicts.map(x=>c.alchemyReferences.find(r=>r.id===x.ref).source.key),Array(3).fill('alchemy:crafted:potion-of-diminution'));
assert.deepEqual(c.aliasConflicts.map(x=>x.values),[[null,1],[null,4],[null,0]]);
assert.deepEqual(c,JSON.parse(JSON.stringify(c)));
// Fail closed if audited source shape drifts. Never execute embedded JS.
for(const changed of [
 workspace.replace('const PHYSICAL_VARIANTS = new Set(', 'const OTHER = new Set('),
 workspace.replace('dc: 2, materialClass: "Legendary Metal"','dc: globalThis.injectedCraftCall(), materialClass: "Legendary Metal"'),
 workspace.replace('name: `${dragon} Dragonhide`','name: `${globalThis.injectedCraftCall()} Dragonhide`'),
 workspace.replace('name: "Mithral Ingot", category:', 'name: "Mithral Ingot", name: "duplicate", category:'),
 workspace.replace('...[...rows(coreVariants), ...rows(hbVariants)].map(variantRecipe).filter(Boolean)','...[...rows(coreVariants)].map(variantRecipe).filter(Boolean)'),
]) { assert.notEqual(changed,workspace);assert.throws(()=>craftingCrosswalk({...input,workspace:changed}),/Crafting crosswalk/); }
assert.throws(()=>craftingCrosswalk({...input,variantPacks:variantPacks.slice(0,2)}),/variant pack inventory changed/);
const duplicate=structuredClone(variantPacks);const trait=duplicate[0].rows.find(r=>r.key==='dancing');duplicate[1].rows.push({...trait});
const collision=craftingCrosswalk({...input,variantPacks:duplicate});assert.equal(collision.recipeCollisions.length,1);assert.equal(collision.recipeCollisions[0].refs.length,2);
const unknown=structuredClone(alchemy);unknown.items[0].payload.alchemy.kind='unreviewed_input';
assert.equal(craftingCrosswalk({...input,alchemy:unknown}).alchemyReferences[0].role,'unresolved-role');
console.log('PASS crafting catalogue source references, material/quality roles, option and source parity, name collisions, unresolved status, and fail-closed data parsing',c.summary);
