// Research inventory only. Roles are search facets, never execution or balance approval.
import {plans} from './spellPlans.mjs';
import {CREATOR_EFFECT_OPERATIONS as vocabulary} from '../../utils/spellRecipes/creatorEffectVocabulary.mjs';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {craftingCrosswalk} from './craftingCatalogue.mjs';
const groups = {
 offense:'damage|bonus damage|extra damage|repeat damage|copy damage|damage objects|object damage|structural damage|drain|critical|extra attack|retaliate|reduce maximum HP|deny healing|prevent healing|block revival|vulnerability|instant death|disintegrate',
 defense:'absorb|barrier|base AC|block|cover|deflect|evade|guard|half cover|immunity|intercept|modify defense|negate|prevent damage|prevent death|protect|redirect hit|reduce damage|replace defense|resist movement|resistance|temporary HP|ward',
 recovery:'heal|copy healing|raise maximum HP|regrow|remove condition|restore|revive|stabilize|cleanse|recovery|repair|purify',
 control:'banish|bind|blind|charm|compel|confuse|disarm|fear|frighten|grapple|petrify|possess|pull|push|restrain|silence|sleep|slow|swallow|trap|command reaction',
 mobility:'climb|dash|grant movement|jump|leap|move|movement|speed|swim|teleport|transport|travel|shift plane',
 rolls:'advantage|disadvantage|add die|roll bonus|roll penalty|roll floor|reroll|roll change|proficiency|expertise|initiative',
 delivery:'attack|auto-hit|save|repeat save|area|cone|sphere|line|emanation|cube|cylinder|allocate|target|select|choose creatures|trigger|repeat|duration|expire|scale|retarget',
 resources:'cost|spend|consume|materials|reserve|reserve dice|sacrifice|caster strain|backlash|backfire|exhaustion|recovery penalty',
 utility:'identify|detect|reveal|locate|telepathy|grant sense|share senses|borrow senses|vision|light|darkness|invisibility|conceal|hide|illusion|create decoys|communicate|language',
 special:'summon|animate|transform|transformation|additional action|grant action|extra turns|copy spell|share spell|store spell|create weapon|create material|fabricate|dispel|modify HP|condition|curse|tether|redirect|replace damage'
};
const facets=Object.fromEntries(Object.entries(groups).flatMap(([g,s])=>s.split('|').map(k=>[k,g])));
const read=file=>JSON.parse(readFileSync(new URL('../../public/items/'+file,import.meta.url),'utf8'));
// Explicit values only. Unresolved options and unsupported kinds stay unpriced.
export function optionRarity(row,kind,value){
 if(!row.appliesTo?.includes(kind)||!Number.isSafeInteger(value)||!row.options?.includes(value)) return null;
 const table=row.rarityByValueOverrides?.[kind]??row.rarityByValue;
 return table?.[value]??null;
}
export function catalogue(){
 const rows=new Map(vocabulary.map(label=>[label,{label,facet:facets[label]??'unclassified',uses:[],parameters:new Set()}]));
 for(const [key,cards] of Object.entries(plans)) cards.forEach(([op,timing,params,dependencies=[]],index)=>{
   const row=rows.get(op);
   if(!row) throw Error('Unknown label '+op);
   const fields=Object.keys(params??{}).sort();
   row.uses.push({key,index,timing,dependencies,fields});
   for(const name of Object.keys(params??{})) row.parameters.add(name);
 });
 const effects=Array.from(rows.values(),r=>({...r,parameters:[...r.parameters].sort(),sourceCount:new Set(r.uses.map(u=>u.key)).size}));
 // Preserve distinctions between identical labels with different parameter shapes.
 const contexts=effects.filter(r=>['command','dismiss','restrict','grant','link'].includes(r.label)).map(r=>{
   const signatures=new Map();
   for(const u of r.uses){
     const key=JSON.stringify(u.fields);
     if(!signatures.has(key)) signatures.set(key,{fields:u.fields,references:[]});
     signatures.get(key).references.push([u.key,u.index]);
   }
   return {label:r.label,signatures:[...signatures.values()]};
 });
 const variantPacks=['magicvariants.json','magicvariants.hb-armor-shield.json','magicvariants.grim-hollow-pg24.json'].map(file=>{
   const pack=read(file);
   return {file,rows:pack.variants??pack};
 });
 const variants=variantPacks.flatMap(({file,rows})=>rows.map(({key,name,rarity,rarityByValue,rarityByValueOverrides,options,appliesTo},index)=>({file,index,key:key??null,name,rarity:rarity??null,rarityByValue:rarityByValue??null,rarityByValueOverrides:rarityByValueOverrides??null,options:options??null,appliesTo:appliesTo??null})));
 const rawAlchemy=read('alchemy-catalog.json');
 const alchemy=rawAlchemy.items.map(({item_key:key,item_name:name,item_type:type,item_rarity:rarity,price_gp:gp})=>({key,name,type,rarity,gp:gp??null}));
 const crafting=craftingCrosswalk({workspace:readFileSync(new URL('../../components/CraftingWorkspace.js',import.meta.url),'utf8'),variantPacks,alchemy:rawAlchemy});
 const summary={plans:Object.keys(plans).length,labels:effects.length,cards:effects.reduce((n,r)=>n+r.uses.length,0),unclassified:effects.filter(r=>r.facet==='unclassified').length,variants:variants.length,alchemy:alchemy.length,potions:alchemy.filter(r=>r.type==='Potion').length};
 return {status:'research-only',summary,effects,contexts,variants,alchemy,crafting};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const data=catalogue();
 console.log(JSON.stringify(process.argv.includes('--full')?data:{...data.summary,crafting:data.crafting.summary},null,2));
}
