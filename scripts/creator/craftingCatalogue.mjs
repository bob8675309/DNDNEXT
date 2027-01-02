// Local research crosswalk. Reads source as data; never imports the workspace,
// runs a crafting check, or makes an item eligible. No balancing weights here.
import { createHash } from 'node:crypto';

const workspacePath = 'components/CraftingWorkspace.js';
const expectedPacks = ['magicvariants.json', 'magicvariants.hb-armor-shield.json', 'magicvariants.grim-hollow-pg24.json'];
const hash = text => createHash('sha256').update(text).digest('hex');
const fail = message => { throw new Error(`Crafting crosswalk: ${message}`); };
const own = (obj, key) => Object.hasOwn(obj, key);

// Deliberately narrow data-literal reader, not a JS interpreter. This only
// accepts the audited declaration shapes and explicit dragon substitutions.
// A changed expression, call, spread, comment or unknown binding fails closed.
function dataLiteral(source, start, bindings = {}) {
 let i = start;
 const skip = () => { while (/\s/.test(source[i] ?? '')) i++; };
 const take = c => { skip(); if(source[i] !== c) fail(`expected ${c} at ${i}`); i++; };
 const token = re => { skip(); const m = source.slice(i).match(re); if(!m) fail(`unexpected data token at ${i}`); i += m[0].length; return m[0]; };
 const string = () => JSON.parse(token(/^"(?:[^"\\\r\n]|\\.)*"/));
 const identifier = () => token(/^[A-Za-z_$][\w$]*/);
 function value() {
  skip(); const c = source[i];
  if(c === '"') return string();
  if(c === '`') {
   const template = token(/^`[^`\\]*`/).slice(1,-1);
   const resolved = template.replace(/\$\{([^{}]+)\}/g, (_, expr) => {
    if(!own(bindings,expr) || typeof bindings[expr] !== 'string') fail(`unsupported template expression ${expr}`);
    return bindings[expr];
   });
   if(resolved.includes('${')) fail('unresolved template expression');
   return resolved;
  }
  if(c === '[') {
   take('['); const a = []; skip();
   while(source[i] !== ']') { a.push(value()); skip(); if(source[i] === ']') break; take(','); skip(); }
   take(']'); return a;
  }
  if(c === '{') {
   take('{'); const obj = {}; skip();
   while(source[i] !== '}') {
    const k = source[i] === '"' ? string() : identifier();
    if(own(obj,k) || ['__proto__','constructor','prototype'].includes(k)) fail(`duplicate or unsafe object key ${k}`);
    skip(); if(source[i] === ':') { take(':'); obj[k] = value(); }
    else { if(!own(bindings,k)) fail(`unsupported shorthand ${k}`); obj[k] = bindings[k]; }
    skip(); if(source[i] === '}') break; take(','); skip();
   }
   take('}'); return obj;
  }
  if(c === '-' || /\d/.test(c ?? '')) { const n = Number(token(/^-?(?:0|[1-9]\d*)(?:\.\d+)?/)); if(!Number.isFinite(n)) fail('nonfinite number'); return n; }
  const name = identifier();
  if(name === 'true') return true;
  if(name === 'false') return false;
  if(name === 'null') return null;
  if(!own(bindings,name)) fail(`unsupported value ${name}`);
  return bindings[name];
 }
 const result = value(); skip(); return {result,end:i};
}
function one(source, needle) {
 const i = source.indexOf(needle);
 if(i < 0 || source.indexOf(needle,i+needle.length) >= 0) fail(`missing or ambiguous source anchor ${needle}`);
 return i+needle.length;
}
function literalAfter(source, anchor, tail=';', bindings={}) {
 const {result,end} = dataLiteral(source,one(source,anchor),bindings);
 if(!source.startsWith(tail,end)) fail(`unexpected expression after ${anchor}`);
 return result;
}
const count = (rows, key) => Object.fromEntries([...new Set(rows.map(r=>r[key]))].sort().map(v=>[v,rows.filter(r=>r[key]===v).length]));
function unique(rows, key, label) {
 const seen = new Set();
 for(const row of rows) { const v=row[key]; if(typeof v!=='string'||!v||seen.has(v)) fail(`missing or duplicate ${label}: ${v}`); seen.add(v); }
}
const fields = obj => Object.keys(obj??{}).sort();
const copy = v => v === undefined ? null : structuredClone(v);
const ref = (file,index,key) => ({file,index,key});
const selectedFields = (obj,keys) => Object.fromEntries(keys.filter(k=>own(obj,k)).map(k=>[k,copy(obj[k])]));

export function craftingCrosswalk({workspace, variantPacks, alchemy}) {
 // Confirm the observed static crafting projection, rather than assuming every
 // row in the builder's loader can be acquired/applied in the workshop.
 for(const anchor of [
  'loadStep("magic variants json", () => json("/items/magicvariants.json")',
  'loadStep("armor/shield variants json", () => json("/items/magicvariants.hb-armor-shield.json")',
  '...[...rows(coreVariants), ...rows(hbVariants)].map(variantRecipe).filter(Boolean)',
  'if (!key || !originalName || PHYSICAL_VARIANTS.has(key)) return null;',
  'const SMITHING_MATERIAL_CATALOG = [...BASE_SMITHING_MATERIAL_CATALOG, ...COMMON_SMITHING_MATERIAL_CATALOG, ...DRAGON_SMITHING_MATERIAL_CATALOG];',
  'return SMITHING_MATERIAL_CATALOG.flatMap((entry) => SMITHING_MATERIAL_QUALITY_TIERS.map((tier) => {',
  'return elements.flatMap(([label, element, detail]) => Object.entries(SMITHING_ESSENCE_TIERS).map(([tier, profile]) => {',
  'alchemy: { kind: "modifier", family: "essence"',
  'smithing: { kind: "temper", materialClass: "Elemental Essence"',
 ]) one(workspace,anchor);
 const excluded = literalAfter(workspace,'const PHYSICAL_VARIANTS = new Set(',');');
 if(!Array.isArray(excluded)||excluded.some(k=>typeof k!=='string')) fail('physical exclusion shape');
 if(JSON.stringify(variantPacks.map(p=>p.file))!==JSON.stringify(expectedPacks)) fail('variant pack inventory changed');
 const variants = variantPacks.flatMap(({file,rows},packIndex)=>rows.map((row,index)=>{
  if(typeof row.key!=='string'||!row.key.trim()||typeof row.name!=='string'||!row.name.trim()||!Array.isArray(row.appliesTo)) fail(`incomplete variant ${file}:${index}`);
  const key = row.key.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'');
  const projection = packIndex===2?'third-pack-reference':excluded.includes(key)?'physical-exclusion':'static-enchant-reference';
  return {
   id:`variant:${file}:${index}`, source:ref(`public/items/${file}`,index,row.key),
   name:row.name, editionSource:row.source??null, projection,
   recipeId:projection==='static-enchant-reference'?`enchant:${key}`:null,
   appliesTo:copy(row.appliesTo), requires:copy(row.requires), options:copy(row.options),
   rarity:row.rarity??null, rarityByValue:copy(row.rarityByValue), rarityByValueOverrides:copy(row.rarityByValueOverrides),
   attunement:copy(row.attunement), charges:copy(row.charges), recharge:copy(row.recharge),
   optionMetadata:selectedFields(row,['rechargeAmount','dcByValue','attackBonusByValue','schools','cursed','light','valueGpDelta']),
   originalProvenance:selectedFields(row,['source_file','source_commit']),
   ruleFields:fields(row), semanticStatus:'unreviewed',
  };
 }));
 unique(variants,'id','variant source reference');
 // A collision is retained as a review candidate, never silently overwritten.
 const projected = variants.filter(v=>v.recipeId);
 const recipeCollisions = [...new Set(projected.map(v=>v.recipeId))].filter(id=>projected.filter(v=>v.recipeId===id).length>1).map(id=>({recipeId:id,refs:projected.filter(v=>v.recipeId===id).map(v=>v.id)}));

 const qualities = literalAfter(workspace,'const SMITHING_MATERIAL_QUALITY_TIERS = ');
 unique(qualities,'key','material quality');
 for(const q of qualities) if(typeof q.label!=='string'||!Number.isFinite(q.bonusPct)) fail('unknown quality shape');
 const definitions = ['BASE_SMITHING_MATERIAL_CATALOG','COMMON_SMITHING_MATERIAL_CATALOG'].flatMap(declaration=>literalAfter(workspace,`const ${declaration} = `).map((data,index)=>({data,declaration,index})));
 const dragons = literalAfter(workspace,'const DRAGON_SMITHING_ELEMENTS = ');
 for(const [dragonIndex,[dragon,element]] of dragons.entries()) {
  if(typeof dragon!=='string'||typeof element!=='string') fail('dragon element shape');
  const declaration='DRAGON_SMITHING_MATERIAL_CATALOG';
  const rows = literalAfter(workspace,`const ${declaration} = DRAGON_SMITHING_ELEMENTS.flatMap(([dragon, element]) => `,');',{dragon,element,'dragon.toLowerCase()':dragon.toLowerCase(),'titleCase(element)':element[0].toUpperCase()+element.slice(1)});
  rows.forEach((data,index)=>definitions.push({data,declaration,index,dragonIndex}));
 }
 const materials = definitions.map(({data:d,declaration,index,dragonIndex})=>{
  if(typeof d.name!=='string'||!Array.isArray(d.allowedItemKinds)||typeof d.qualityModel!=='string'||!Number.isFinite(d.dc)) fail(`unknown material profile ${declaration}:${index}`);
  // Declared stock profile != verified eligibility (some existing name filters
  // conflict with profiles). Keep the exact source and avoid inferring grade.
  return {
   id:`smithing:${declaration}:${dragonIndex??'-'}:${index}`,
   source:{file:workspacePath,declaration,index,dragonIndex:dragonIndex??null},
   name:d.name, category:d.category, rarity:d.rarity, materialClass:d.materialClass,
   qualityModel:d.qualityModel, declaredRoles:['smithing-profile'],
   allowedItemKinds:copy(d.allowedItemKinds), allowedWeaponFamilies:copy(d.allowedWeaponFamilies),
   affinityTags:copy(d.affinityTags), element:d.element??null, sourceDcModifier:d.dc,
   ruleFields:fields(d), semanticStatus:'unreviewed',
  };
 });
 unique(materials,'id','smithing reference');
 const materialQualities = materials.flatMap(m=>qualities.map(q=>({id:`${m.id}:quality:${q.key}`,materialRef:m.id,qualityKey:q.key,label:q.label,sourceBonusPct:q.bonusPct})));
 unique(materialQualities,'id','quality reference');

 const essenceTiers = literalAfter(workspace,'const SMITHING_ESSENCE_TIERS = ');
 const essenceStart=one(workspace,'function buildPurchasedEssenceCatalog(isAdmin = false) {');
 const virtualAnchor='function buildAdminVirtualCraftingMaterials(isAdmin = false) {';
 const virtualStart=one(workspace,virtualAnchor);
 const essenceFunction=workspace.slice(essenceStart,virtualStart-virtualAnchor.length);
 const elements = literalAfter(essenceFunction,'const elements = ');
 const essences = elements.flatMap(([label,element],index)=>Object.entries(essenceTiers).map(([tier,p])=>{
  if(typeof label!=='string'||typeof element!=='string'||typeof p.label!=='string'||!Number.isFinite(p.damagePct)||!Number.isFinite(p.dcModifier)) fail('unknown essence profile');
  return {
   id:`essence:${index}:${tier}`, source:{file:workspacePath,declaration:'buildPurchasedEssenceCatalog',index,tier},
   name:`${label} ${p.label}`, element, tier, rarity:p.rarity,
   declaredRoles:['smithing-temper','alchemy-modifier'], sourceDamagePct:p.damagePct,
   sourceDcModifier:p.dcModifier, semanticStatus:'unreviewed',
  };
 }));
 unique(essences,'id','essence reference');
 const mergeAnchor='function mergeCraftingResources(';
 const virtualFunction=workspace.slice(virtualStart,one(workspace,mergeAnchor)-mergeAnchor.length);
 const virtualStock=literalAfter(virtualFunction,'const rows = ').map(([name,category,rarity],index)=>({id:`virtual:${index}`,source:{file:workspacePath,declaration:'buildAdminVirtualCraftingMaterials',index},name,category,rarity,role:'admin-test-reference'}));

 const alchemyReferences=alchemy.items.map((row,index)=>{
  const p=row.payload?.alchemy;
  if(!p||typeof row.item_key!=='string'||typeof row.item_name!=='string') fail(`missing alchemy profile ${index}`);
  const role=['ingredient','modifier','reagent','catalyst'].includes(p.kind)?'input-reference':p.kind==='crafted_product'?'product-reference':'unresolved-role';
  return {
   id:`alchemy:${index}`, source:ref('public/items/alchemy-catalog.json',index,row.item_key),
   name:row.item_name, type:row.item_type??null, rarity:row.item_rarity??null,
   kind:p.kind??null, role, version:p.codexVersion??alchemy.version??null,
   family:p.family??null, slotType:p.slotType??null, brewTags:copy(p.brewTags),
   bonuses:copy(p.bonuses), craftDcReduction:p.craftDcReduction??null,
   templateKey:p.templateKey??null, formulaFamily:p.formulaFamily??null,
   requiredTagsAny:copy(p.requiredTagsAny), requiredTagsAll:copy(p.requiredTagsAll),
   sourceMetadata:selectedFields(p,[
    'cores','modifierRequired','baseDiceCount','baseDieSize','baseFlatBonus',
    'base_dice_count','base_die_size','base_flat_bonus','dice_purpose','baseUses',
    'baseAreaFeet','areaShape','saveAbility','duration','use','themeTag',
   ]), ruleFields:fields(p), semanticStatus:'unreviewed',
  };
 });
 unique(alchemyReferences,'id','alchemy source reference');
 // Names can suggest a reconciliation task; they are never an identity join.
 const names=new Map();
 for(const row of [...materials,...essences,...virtualStock,...alchemyReferences]) {
  const k=row.name.trim().toLowerCase(); if(!names.has(k)) names.set(k,[]); names.get(k).push(row.id);
 }
 const sameNameCandidates=[...names].filter(([,refs])=>refs.length>1).map(([name,refs])=>({name,refs}));
 const aliasConflicts=alchemyReferences.flatMap(r=>[
  ['baseDiceCount','base_dice_count'], ['baseDieSize','base_die_size'], ['baseFlatBonus','base_flat_bonus'],
 ].filter(([a,b])=>own(r.sourceMetadata,a)&&own(r.sourceMetadata,b)&&r.sourceMetadata[a]!==r.sourceMetadata[b])
  .map(([a,b])=>({ref:r.id,fields:[a,b],values:[r.sourceMetadata[a],r.sourceMetadata[b]]})));
 const summary={
  variantProjections:count(variants,'projection'), materialProfiles:materials.length,
  qualityReferences:materialQualities.length, essenceReferences:essences.length,
  virtualStockReferences:virtualStock.length, alchemyRoles:count(alchemyReferences,'role'),
  alchemyKinds:count(alchemyReferences,'kind'), sameNameCandidates:sameNameCandidates.length,
  recipeCollisions:recipeCollisions.length, aliasConflicts:aliasConflicts.length,
 };
 return {
  status:'research-only', executionSupported:false, summary,
  sourceFingerprints:{workspaceSha256:hash(workspace),
   variantRowsSha256:Object.fromEntries(variantPacks.map(p=>[p.file,hash(JSON.stringify(p.rows))])),
   alchemyJsonSha256:hash(JSON.stringify(alchemy))},
  variants, materials, materialQualities, essences, virtualStock, alchemyReferences,
  sameNameCandidates, recipeCollisions, aliasConflicts,
 };
}
