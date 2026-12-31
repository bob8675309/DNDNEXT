import { plans } from './spellPlans.mjs';

// A match indicates a topic to inspect, never a grant or executable rule.
const cues = {
  preservation:/decay|perishable|aging|wither/i,
  alert:/alarm|alert|audible|sound|noise/i,
  adaptation:/appearance|gills|claws|fangs|horns|hooves|breathe/i,
  storage:/storing|store a spell|stored spell|releas/i,
  select:/\b(?:target|creature|object|point|space|willing|choose|self)\b/i,
  area:/\b(?:sphere|emanation|cone|line|cube|radius|cylinder|wall)\b/i,
  attack:/\b(?:attack roll|spell attack|weapon attack|on a hit)\b/i,
  save:/saving throw|failed save|successful save/i,
  damage:/damage/i, heal:/regain\w* .*?hit points?|heal(?:ing|s)?\b/i,
  'temporary HP':/temporary hit points/i, 'max HP':/hit point maximum|maximum hit points/i,
  'condition review':/condition|blinded|deafened|charmed|frightened|grappled|incapacitated|invisible|paralyzed|petrified|poisoned|prone|restrained|stunned|unconscious/i,
  defense:/armor class|\bAC\b|resistance|immun|vulnerab|cover\b/i,
  'roll change':/advantage|reroll|disadvantage|bonus to|penalty to/i,
  'forced movement':/push|pull|dragged|knocked|forcibly/i,
  teleport:/teleport|transport|portal|another plane/i,
  movement:/speed|movement|difficult terrain|flying|climb|swim/i,
  'action economy':/reaction|bonus action|magic action|take actions|use an action/i,
  visibility:/light\b|darkness|obscured|invisible|vision|sight/i,
  detection:/sense|detect|learn|locate|reveal|perceive/i,
  communication:/speak|understand|communicat|telepath|message|language/i,
  compel:/command|obey|control|compel|orders/i,
  transformation:/transform|assume|shapechange|form of|changes? .*?form/i,
  summon:/summon|conjure|spirit|stat block|initiative/i,
  creation:/create|appears? in|bring into existence|manifest/i,
  illusion:/illus|disguise|image|duplicate/i,
  barrier:/wall|barrier|cannot pass|can.t pass|blocked/i,
  terrain:/ground|terrain|soil|water|stone|weather|wind/i,
  equipment:/wear|carry|carried|wield|weapon|armor|equipment|holding/i,
  resource:/expend|spend|hit (?:point )?di[ec]|charges?|consume/i,
  'zero HP':/\b0 hit points?|would die|instant death|drop to zero/i,
  revival:/return.*life|dead creature|corpse|revive|resurrect/i,
  interrupt:/interrupt|negate|counter|dispel|suppress|prevent/i,
  timing:/whenever|first time|each turn|once per|at the (?:start|end)|until|enters|when /i,
  expiry:/\bends?\b|disappears?|dismiss|cast .* again|expire/i,
  scaling:/level|increases? by/i,
  choice:/choose|choice|one of the following|option/i,
  'table review':/table|roll a d\d|random/i,
  adjudication:/\bDM\b|Dungeon Master|at the discretion/i
};
const tokens = {
  dice:/\b\d*d(?:4|6|8|10|12|20|100)\b(?:\s*[+-]\s*\d+\b)?/gi,
  distances:/\b\d+(?:,000)?[- ](?:feet|foot|miles?)\b/gi,
  types:/\b(?:acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)\b/gi,
  abilities:/\b(?:strength|dexterity|constitution|intelligence|wisdom|charisma)\b/gi,
  shapes:/\b(?:sphere|cone|cube|cylinder|line|emanation|radius)\b/gi,
  conditions:/\b(?:blinded|deafened|charmed|frightened|grappled|incapacitated|invisible|paralyzed|petrified|poisoned|prone|restrained|stunned|unconscious)\b/gi,
  branches:/\b(?:on a hit|on a miss|on a failed save|on a successful save|half as much|once per turn|first time|start of|end of|willingly|instead|unless|otherwise)\b/gi,
  amounts:/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/gi
};
function inspect(field, body) {
  if (!body) return [];
  return Array.from(body.matchAll(/[^.!?\n]+[.!?]*/g), m => {
    const params = {};
    for (const [key,re] of Object.entries(tokens)) {
      const values = [...new Set(m[0].toLowerCase().match(re))];
      if (values.length) params[key] = values;
    }
    const topics = Object.keys(cues).filter(k => cues[k].test(m[0]));
    return {field, start:m.index, end:m.index+m[0].length, topics, params};
  });
}
// Private inputs may carry the raw component or a narrow projection.
// Retain evidence only. A price tag may cover just one item in a set.
export function materialEvidence(row){
  const value=row.material_component??row.raw_payload?.components?.m;
  const text=(typeof value==='string'?value:value?.text)||row.material_text||'';
  if(!row.components_m&&!value&&!text)return null;
  if(typeof text!=='string')throw Error('Invalid material description');
  const evidence={consumption:'unknown'};
  if(value?.cost!=null){
    if(!Number.isSafeInteger(value.cost)||value.cost<0)throw Error('Invalid material cost tag');
    evidence.catalogCostCP=value.cost;
  }
  if(value?.consume!=null){
    if(![true,false,'optional'].includes(value.consume))throw Error('Invalid material consumption tag');
    evidence.consumption=value.consume===true?'consumed':value.consume===false?'retained':'conditional';
  }
  const prices=Array.from(text.matchAll(/(?<![\d.,])\b(\d{1,3}(?:,\d{3})+|\d+)\s*\+?\s*(cp|sp|ep|gp|pp|(?:copper|silver|electrum|gold|platinum) pieces?)\b/gi),
    ([,digits,unit])=>({amount:Number(digits.replaceAll(',','')),unit:unit[0].toLowerCase()+'p'}));
  if(prices.length)evidence.listedAmounts=prices;
  if(prices.length>1||/\b(each|per|every|apiece)\b/i.test(text))evidence.checkQuantity=true;
  if(!text.trim())evidence.checkSource=true;
  return evidence;
}

export function analyze(rows, ledger = []) {
  const preferred = new Set(rows.filter(r=>r.source==='XPHB').map(r=>r.slug));
  const seen = new Set();
  const prior = new Map(ledger.map(r=>[r.key,r.mechanics]));
  return rows.map(r=>{
    const key = r.spell_key;
    if (!r.slug || !r.source || key!==r.slug+'|'+r.source.toUpperCase() ||
        seen.has(key) || !r.description?.trim()) throw Error('Review source identity or text '+key);
    seen.add(key);
    const clauses = ['description','higher_level_text','scaling_text']
      .filter(f=>f!=='scaling_text'||r[f]!==r.higher_level_text)
      .flatMap(f=>inspect(f,r[f]));
    const material=materialEvidence(r);
    const steps = Object.hasOwn(plans,key) ? structuredClone(plans[key]) : [];
    return {key,name:r.name,source:r.source,page:r.page,
      edition:r.source==='XPHB'?'2024 handbook':preferred.has(r.slug)?'alternate printing':'source review',
      prior:prior.get(key)||[],status:steps.length?'base plan':'unreviewed',
      casting:{level:r.level,school:r.school,time:r.casting_time,ritual:r.ritual,
        components:['v','s','m'].filter(c=>r['components_'+c]),materialReview:!!material,
        ...(material&&{material})},
      targeting:{range:r.range_text,shape:r.area_type,size:r.area_size},
      lifecycle:{duration:r.duration_text,concentration:r.concentration},
      hints:{save:r.saving_throw_abilities,attack:r.attack_type,damage:r.damage_dice,
        types:r.damage_types,healing:r.healing_dice},
      clauses,steps};
  });
}

// Preserve provenance per block. Never import the donor's casting envelope on a transfer.
export function fork(row, kind, indexes=row.steps.map((_,i)=>i)) {
  if (!['spell','item','potion'].includes(kind) || !Array.isArray(indexes) ||
      Array.from(indexes).some((v,i)=>!Number.isInteger(v)||!row.steps[v]||(i>0&&v<=indexes[i-1])))
    throw Error('Invalid draft selection');
  const spell = kind==='spell';
  return structuredClone({draftOnly:true,kind,name:row.name,sourceKey:row.key,
    activation:spell?row.casting:{trigger:kind==='potion'?'drink':'choose trigger',
      resource:kind==='potion'?'one dose':'choose charge policy'},
    targeting:spell?row.targeting:{recipient:kind==='potion'?'drinker':'choose recipient'},
    lifecycle:spell?row.lifecycle:{duration:null,concentration:null},
    blocks:row.steps.length ? indexes.map(i=>({sourceKey:row.key,index:i,operation:row.steps[i][0],path:row.steps[i][4]||null,
      when:row.steps[i][1],params:row.steps[i][2],requires:row.steps[i][3]||[]})) :
      row.clauses.map(c=>({sourceKey:row.key,field:c.field,start:c.start,end:c.end,
        operation:'review',when:'unresolved',topics:c.topics,params:c.params})),
    review:['source eligibility and full text','dependencies and ordering','scaling and costs',
      'targets and DC','duration, concentration and stacking','authority and replay']});
}

// Copy a complete source chain once in source order, even for diamond dependencies.
export function chainIndexes(row,index) {
  const needed = new Set();
  function visit(i) {
    if (!Number.isInteger(i) || !row.steps[i]) throw Error('Unknown source card');
    if (needed.has(i)) return;
    needed.add(i);
    for (const j of row.steps[i][3]||[]) {
      if (j>=i) throw Error('Dependencies must precede their consumer');
      visit(j);
    }
  }
  visit(index);
  return [...needed].sort((a,b)=>a-b);
}

// Check provenance and ordering, never infer semantic compatibility after editing.
export function dependencyWarnings(blocks) {
  const seen = new Map(), warnings = [];
  blocks.forEach((b,i)=>{
    if (!Number.isInteger(b.index)) return;
    const prior = seen.get(b.sourceKey)||new Set();
    for (const j of b.requires||[]) {
      if (!prior.has(j)) warnings.push('Card '+(i+1)+' needs '+b.sourceKey+' card '+(j+1)+' earlier in the draft.');
    }
    if (prior.has(b.index)) warnings.push('Repeated '+b.sourceKey+' card '+(b.index+1)+'. Check stacking.');
    prior.add(b.index);
    seen.set(b.sourceKey,prior);
  });
  return warnings;
}

// Only labelled cards and their transitive setup belong to a selected alternative.
export function pathIndexes(row,path) {
  if (typeof path!=='string' || !path.trim()) throw Error('Missing path');
  const indexes=new Set();
  row.steps.forEach((card,i)=>{
    if (card[4]!==path) return;
    for (const j of chainIndexes(row,i)) {
      if (row.steps[j][4] && row.steps[j][4]!==path) throw Error('Conflicting source paths');
      indexes.add(j);
    }
  });
  if (!indexes.size) throw Error('Unknown path');
  return [...indexes].sort((a,b)=>a-b);
}
