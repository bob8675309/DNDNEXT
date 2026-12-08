// Historical public SQL characterization only. Never import into application runtime.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const pins = [
  ['20260608_alchemy_neutral_tags_individual_recipes','d4c432aaf3063846e68bd345685284d058b3ff4f'],
  ['20260611_10_alchemy_v9_breath_growth_heroism','e0346a54c54fded1b13d8db8b3aec99cc4ea3543'],
  ['20260611_20_alchemy_v9_bomb_area_save','22a889aa0f01a068b8c236396e0116a85cbd3a55'],
  ['20260612_10_alchemy_v10_renames','f41c9a56364161ff912b54fcb610a82fe01d369c'],
  ['20260612_20_alchemy_v10_recipes','1f8e78b6f0128eb6ac1cfc5215ae61cb696effbb'],
];
const sources = pins.map(([p, expected]) => {
  const bytes = readFileSync(new URL('../../../sql/'+p+'.sql', import.meta.url));
  const digest = createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(digest, expected, p+' source drift');
  return bytes.toString('utf8');
});
const [s8,s9,sBomb,sRename,s10] = sources;
function seed(sql, tag) {
  const delimiter='$'+tag+'$';
  const parts=sql.split(delimiter);
  assert.ok(parts.length>2 && parts.length%2===1);
  return parts.filter((_,i)=>i%2===1).map(JSON.parse);
}
const [v8,v8Insert]=seed(s8,'recipes');
const [v9]=seed(s9,'alchemy_v9');
const [bombs]=seed(sBomb,'alchemy_v9');
const [v10]=seed(s10,'alchemy_v10');
const key = row => row.name.toLowerCase();
const renames = [...sRename.matchAll(/SET name='([^']+)' WHERE lower\(name\)(?: IN \(([^)]+)\)|='([^']+)');/g)].map(m=>[m[1],m[2]?[...m[2].matchAll(/'([^']+)'/g)].map(x=>x[1]):[m[3]]]);
const removed = [...sRename.match(/DELETE FROM public\.recipes WHERE lower\(name\) IN \(([^)]+)\)/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
const map8=new Map(v8.map(x=>[key(x),x]));
const map9=new Map([...map8,...v9.map(x=>[key(x),x])]);
const map10=new Map(map9);
for(const [name, old] of renames) {
  for(const k of old) if(map10.has(k)) {map10.set(name.toLowerCase(),{...map10.get(k),name});map10.delete(k);}
}
for(const k of removed) map10.delete(k);
for(const row of v10) map10.set(key(row),row);
function pass(id, description, check) {check();console.log('PASS C33TX-'+id+': '+description);}
const acid=rows=>rows.find(r=>r.name==='Potion of Acid Breath');
const scoped=/AND lower\(coalesce\(target\.discipline,target\.recipe_type,''\)\)='alchemy'/g;
function sourceTests() {
  pass(292,'five exact public Git blob pins verified',()=>assert.equal(sources.length,5));
  pass(293,'v8 original update and insert seed payloads identical',()=>assert.deepEqual(v8,v8Insert));
  pass(294,'106 distinct v8 recipe names',()=>{assert.equal(v8.length,106);assert.equal(map8.size,106);});
  pass(295,'13 v9 definitions add nine distinct names',()=>{assert.equal(v9.length,13);assert.equal(map9.size,115);});
  pass(296,'20 distinct bomb metadata rows have area and save',()=>{assert.equal(bombs.length,20);assert.equal(new Set(bombs.map(key)).size,20);assert.ok(bombs.every(x=>x.base_area_feet===10&&x.save_ability));});
  pass(297,'six rename groups preserve seven explicit historical aliases',()=>{assert.equal(renames.length,6);assert.equal(renames.flatMap(x=>x[1]).length,7);});
  pass(298,'two explicit legendary deletions and duplicate consolidation retained',()=>{assert.deepEqual(removed,['potion of giant size','potion of storm giant strength']);assert.match(sRename,/PARTITION BY lower\(name\)/);assert.match(sRename,/x\.rn>1/);});
  pass(299,'original v8 and v10 name-only updates are unsafe across professions',()=>{assert.match(s8,/FROM seed\s+WHERE lower\(target\.name\)=lower\(seed\.name\);/);assert.match(s10,/FROM _alchemy_v10_recipe_seed seed WHERE lower\(target\.name\)=lower\(seed\.name\);/);});
  pass(300,'v9 seed update and insert use Alchemy scope',()=>assert.equal([...s9.matchAll(scoped)].length,2));
  pass(301,'bomb update uses section but no profession scope',()=>{assert.match(sBomb,/AND target\.alchemy_section='Bombs'/);assert.doesNotMatch(sBomb,/target\.discipline/);});
  pass(302,'22 v10 records yield 114 limited reconstructed names',()=>{assert.equal(v10.length,22);assert.equal(map10.size,114);assert.ok(removed.every(k=>!map10.has(k)));});
  pass(303,'historical acid breath rebalance and new transformation are not approved future balance',()=>{assert.equal(acid(v9).base_dice_count,4);assert.equal(acid(v10).base_dice_count,3);assert.ok(map10.has('potion of storm giant transformation'));});
}
function replay() {
  // A separate scratch database, not the signed fixture's public schema.
  assert.equal(process.env.GITHUB_ACTIONS,'true');
  assert.equal(process.env.CI,'true');
  assert.equal(process.env.DNDNEXT_NPC_PROFILE_LOCAL_CONFIRM,'DISPOSABLE_LOCAL_GOTRUE_ONLY');
  assert.equal(process.env.PGHOST,'127.0.0.1');
  assert.equal(process.env.PGPORT,'54322');
  assert.equal(process.env.PGUSER,'postgres');
  assert.equal(process.env.PGDATABASE,'postgres');
  const db='c33_historical_recipe_replay';
  function sql(input, database=db) {
    const result=spawnSync('psql',['-X','-qAt','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-p','54322','-U','postgres','-d',database],{input,encoding:'utf8',maxBuffer:16*1024*1024});
    if(result.status!==0) throw new Error('scratch psql failed: '+result.stderr);
    return result.stdout.trim();
  }
  // Use only the original recipe update/insert CTEs from v8, not unrelated plant/catalog mutations.
  const start=s8.lastIndexOf('WITH seed AS (',s8.indexOf('$recipes$'));
  const end=s8.indexOf('CREATE INDEX IF NOT EXISTS recipes_alchemy_section_group_idx',start);
  assert.ok(start>=0&&end>start);
  const recipe8='BEGIN;\n'+s8.slice(start,end)+'\nCOMMIT;';
  // Synthetic table shape derived from original v9 recordset declaration, not a hosted schema claim.
  const cols=s9.match(/\$alchemy_v9\$::jsonb\) AS seed\(([^;]+)\);/)[1];
  assert.match(cols,/name text/);
  assert.match(cols,/save_ability text/);
  const rows=()=>JSON.parse(sql("SELECT coalesce(jsonb_agg(to_jsonb(r)-'updated_at'-'created_at' ORDER BY id),'[]'::jsonb) FROM public.recipes r;"));
  const lookup=(rs,name)=>rs.find(r=>r.name.toLowerCase()===name.toLowerCase());
  const sameIds=(before,after)=>before.every(x=>lookup(after,x.name)?.id===x.id);
  sql('CREATE DATABASE '+db+' TEMPLATE template0;','postgres');
  try {
    sql('CREATE TABLE public.recipes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now(), '+cols+');');
    sql(recipe8);
    const a=rows();
    pass(304,'original v8 recipe slice inserts 106 unique rows',()=>{assert.equal(a.length,106);assert.equal(new Set(a.map(key)).size,106);});
    sql(recipe8);
    pass(305,'v8 repeat preserves recipe UUIDs and all non-timestamp fields',()=>assert.deepEqual(rows(),a));
    sql(s9);
    const b=rows();
    pass(306,'v9 adds nine rows and preserves all pre-existing UUIDs',()=>{assert.equal(b.length,115);assert.ok(sameIds(a,b));});
    pass(307,'original v9 Acid Breath uses four dice',()=>assert.equal(lookup(b,'Potion of Acid Breath').base_dice_count,4));
    sql(sBomb);
    const c=rows();
    pass(308,'all 20 original bomb metadata updates materialize',()=>{for(const x of bombs){const y=lookup(c,x.name);assert.equal(Number(y.base_area_feet),x.base_area_feet);assert.equal(y.area_shape,x.area_shape);assert.equal(y.save_ability,x.save_ability);}});
    sql(sRename);
    const d=rows();
    pass(309,'all present historical single-source renames preserve original UUIDs',()=>{let checked=0;for(const [name,old] of renames){const present=old.map(k=>lookup(c,k)).filter(Boolean);if(present.length===1&&!lookup(c,name)){assert.equal(lookup(d,name).id,present[0].id);checked++;}}assert.ok(checked>0);});
    pass(310,'legendary deletions remove both original UUIDs',()=>{for(const k of removed){assert.ok(lookup(c,k));assert.ok(!d.some(x=>x.id===lookup(c,k).id));}});
    sql(s10);
    const e=rows();
    pass(311,'v10 yields 114 rows, retains acid UUID and changes dice to three',()=>{assert.equal(e.length,114);assert.equal(lookup(e,'Potion of Acid Breath').id,lookup(b,'Potion of Acid Breath').id);assert.equal(lookup(e,'Potion of Acid Breath').base_dice_count,3);});
    sql(sRename);sql(s10);
    pass(312,'v10 replay preserves non-timestamp values and UUIDs',()=>assert.deepEqual(rows(),e));
    const cross='10000000-0000-4000-8000-000000000001';
    sql("INSERT INTO public.recipes(id,name,discipline,recipe_type) VALUES ('"+cross+"','Potion of Acid Breath','Smithing','smithing');");
    sql(s9);
    assert.equal(rows().find(x=>x.id===cross).discipline,'Smithing');
    sql(s10);
    pass(313,'RED characterization: original v10 converts same-name Smithing row that v9 protected',()=>assert.equal(rows().find(x=>x.id===cross).discipline,'Alchemy'));
    const duplicate='10000000-0000-4000-8000-000000000002';
    const healing=lookup(e,'Healing Potion').id;
    sql("INSERT INTO public.recipes(id,name,discipline,recipe_type,updated_at) VALUES ('"+duplicate+"','Healing Draught','Smithing','smithing',now()+interval '1 day');");
    sql(sRename);
    pass(314,'RED characterization: unscoped rename dedup deletes legitimate Alchemy UUID',()=>{const rs=rows();assert.ok(!rs.some(x=>x.id===healing));assert.equal(rs.find(x=>x.id===duplicate).name,'Healing Potion');});
    const cross8='10000000-0000-4000-8000-000000000003';
    sql("INSERT INTO public.recipes(id,name,discipline,recipe_type) VALUES ('"+cross8+"','Antitoxin','Enchanting','enchanting');");
    sql(recipe8);
    pass(315,'RED characterization: original v8 name match converts same-name Enchanting row',()=>assert.equal(rows().find(x=>x.id===cross8).discipline,'Alchemy'));
  } finally {
    sql('DROP DATABASE '+db+';','postgres');
    assert.equal(sql("SELECT count(*) FROM pg_database WHERE datname='"+db+"';",'postgres'),'0');
    console.log('PASS C33-HISTORICAL-REPLAY-CLEANUP: scratch database removed');
  }
}
assert.ok(process.argv.length===2 || (process.argv.length===3&&process.argv[2]==='--replay'));
if(process.argv[2]==='--replay') replay(); else sourceTests();
