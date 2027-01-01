// Disposable exact-head Pages Router fixture. No live accounts, DB, or API.
// Run only via run_creator_draft_probe.mjs in a dedicated detached worktree.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const origin='http://127.0.0.1:3189';
if (process.argv.includes('--prepare')) {
  assert.equal(process.env.DNDNEXT_CREATOR_PROBE,'1');
  assert.equal(process.env.NEXT_PUBLIC_CREATOR_DRAFT_PREVIEW,'1');
  // A detached, clean linked worktree is mandatory. Never alter the owner's checkout.
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
  assert.equal(git('rev-parse','--show-toplevel').replaceAll('\\','/'),process.cwd().replaceAll('\\','/'));
  assert.notEqual(git('rev-parse','--git-dir'),git('rev-parse','--git-common-dir'));
  assert.equal(git('rev-parse','--abbrev-ref','HEAD'),'HEAD');
  assert.equal(git('status','--porcelain'),'');
  const spellPage=readFileSync('pages/admin/spells.js','utf8');
  const importLine='import { supabase } from "../../utils/supabaseClient";';
  assert.equal(spellPage.split(importLine).length,2);
  for(const p of ['pages/admin/__creator_spell_probe.jsx','pages/__creator_item_probe.jsx','scripts/fixtures/__creatorPreviewSupabase.mjs'])assert.equal(existsSync(p),false);
  writeFileSync('scripts/fixtures/__creatorPreviewSupabase.mjs',`
const calls=()=>window.__creatorProbeCalls??=[];
const row={id:'fixture-spell',spell_key:'fixture-spell|XPHB',name:'Fixture catalog spell',source:'XPHB',level:1,school:'Evocation',
 classes:[],damage_types:[],saving_throw_abilities:[],components_v:true,description:'Synthetic reference only.'};
export const supabase={
 auth:{getSession:async()=>({data:{session:{user:{id:'fixture-admin'}}}})},
 rpc:async(name)=>{
   calls().push('rpc:'+name);
   if(name==='is_admin')return {data:!window.location.search.includes('nonadmin=1')};
   throw Error('Unexpected write '+name);
 },
 from(name){
   calls().push('from:'+name);
   if(name!=='spells_catalog')throw Error('Unexpected table '+name);
   const q={select:()=>q,order:()=>q,limit:async()=>({data:[row]})};return q;
 }
};`,{flag:'wx'});
  writeFileSync('pages/admin/__creator_spell_probe.jsx',spellPage.replace(importLine,
    'import { supabase } from "../../scripts/fixtures/__creatorPreviewSupabase.mjs";'),{flag:'wx'});
  writeFileSync('pages/__creator_item_probe.jsx',`
import {useState} from 'react';
import MagicVariantBuilder from '../components/MagicVariantBuilder';
const base={id:'fixture-axe',name:'Fixture Axe',dmg1:'1d12',dmgType:'S',weight:7,__cls:{uiType:'Melee Weapon'}};
export default function Probe(){
 const [open,setOpen]=useState(true),[result,setResult]=useState(null);
 return <><button type="button" onClick={()=>setOpen(true)}>Reopen</button>
   <output>{JSON.stringify(result)}</output>
   <MagicVariantBuilder key={open?'open':'closed'} open={open} onClose={()=>setOpen(false)} baseItem={base}
     allItems={[base]} variantCatalog={[]} onBuild={(obj,selected)=>{setResult({obj,selected});setOpen(false)}}/>
 </>;
}`,{flag:'wx'});
  // Do not mount global tracking, profile, auth or tactical overlays in this
  // synthetic fixture. Original page and modal source are otherwise retained.
  writeFileSync('pages/_app.js',`
import "bootstrap/dist/css/bootstrap.min.css";
import "../styles/spell-admin.css";
import "../styles/spell-card.css";
export default function App({Component,pageProps}){return <Component {...pageProps}/>}`);
  console.log('Prepared isolated editor probes (synthetic auth/catalog, no hosted requests).');
} else {
  const {chromium}=createRequire(resolve(process.argv[2]||'.','package.json'))('playwright-core');
  const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  try {
    const page=await browser.newPage({viewport:{width:1024,height:900}});
    const errors=[],external=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      if(new URL(r.request().url()).origin===origin)return r.continue();
      external.push(r.request().url());return r.abort();
    });
    page.setDefaultTimeout(20000);
    const key='fixture-effect|XPHB';
    const blocks=[
      {sourceKey:key,index:0,operation:'light',when:'activation',path:null,requires:[],params:{brightFt:10,additionalDimFt:20}},
      {sourceKey:key,index:1,operation:'condition',when:'hit',path:null,requires:[0],params:{condition:'poisoned'}},
      {sourceKey:key,index:2,operation:'reveal',when:'hit',path:null,requires:[1],params:{dimFt:5}},
      {sourceKey:'custom',operation:'custom effect',when:'trigger',params:{note:'Synthetic effect'}},
      {sourceKey:'custom',operation:'light',when:'activation',params:{brightFt:10,additionalDimFt:20},previousSource:[key,0,['light','activation',{brightFt:5,additionalDimFt:5}]]}
    ];
    const draft=kind=>({draftOnly:true,name:'Fixture effect draft',sourceKey:key,kind,activation:{trigger:'review'},targeting:{},lifecycle:{},blocks,
      sharedCosts:{forged:true}});
    const section=page.getByRole('region',{name:'Shared effect draft preview'});
    const input=section.locator('input[type=file]');
    const upload=(kind)=>input.setInputFiles({name:'draft.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(draft(kind)))});
    async function check(kind){
      await section.getByText(new RegExp('Fixture effect draft.*'+kind+'.*fixture-effect')).waitFor();
      await section.getByText('5 cards · 3 partial previews · 2 manual review',{exact:true}).waitFor();
      assert.match(await section.innerText(),/Bright 10 ft · total radius 30 ft/);
      assert.match(await section.innerText(),/Condition: poisoned/);
      assert.match(await section.innerText(),/Visibility review required/);
      assert.match(await section.innerText(),/Recovered custom effect/);
      assert.equal(await section.locator('article').count(),5);
      return section.locator('article').allTextContents();
    }
    await page.goto(origin+'/admin/__creator_spell_probe',{timeout:120000});
    await page.getByText('Fixture catalog spell',{exact:true}).first().waitFor();
    await upload('spell');
    const spell=await check("spell");
    const pending=page.waitForEvent('download');
    await section.getByRole('button',{name:'Download creator draft'}).click();
    const canonical=await (await pending).path();
    const normalized=JSON.parse(readFileSync(canonical,'utf8'));
    assert.equal(normalized.format,'DNDNext-creator-draft-1');
    assert.equal(normalized.draft.sharedCosts,undefined);
    assert.deepEqual(normalized.draft.blocks,blocks);
    await input.setInputFiles(canonical);
    assert.deepEqual(await check("spell"),spell);
    await upload('item');
    await section.getByRole('alert').filter({hasText:'Previous preview retained'}).waitFor();
    assert.deepEqual(await section.locator('article').allTextContents(),spell);
    assert.equal(await page.getByRole('button',{name:'Import reviewed batch'}).isDisabled(),true);
    const calls=await page.evaluate(()=>window.__creatorProbeCalls);
    assert.deepEqual([...new Set(calls)].sort(),['from:spells_catalog','rpc:is_admin']);
    // Reject structural edits that would break the source-qualified chain.
    await section.getByRole('button',{name:'Move card 1 down',exact:true}).click();
    await section.getByRole('alert').filter({hasText:'break a source prerequisite'}).waitFor();
    assert.deepEqual(await section.locator('article').allTextContents(),spell);
    await section.getByRole('button',{name:'Remove card 1',exact:true}).click();
    await section.getByRole('alert').filter({hasText:'break a source prerequisite'}).waitFor();
    assert.deepEqual(await section.locator('article').allTextContents(),spell);
    // Typed controls update the actual canonical draft, never the source row.
    await section.getByRole('button',{name:'Edit card 1',exact:true}).click();
    await section.getByLabel('Bright light (ft)',{exact:true}).fill('15');
    await section.getByRole('button',{name:'Apply changes',exact:true}).click();
    await section.getByText('Bright 15 ft · total radius 35 ft',{exact:true}).waitFor();
    await section.getByRole('button',{name:'Edit card 1',exact:true}).click();
    await section.getByLabel('Parameters (JSON)',{exact:true}).fill('not json');
    await section.getByRole('button',{name:'Apply changes',exact:true}).click();
    await section.getByRole('alert').filter({hasText:'Draft unchanged'}).waitFor();
    await section.getByRole('button',{name:'Cancel editing',exact:true}).click();
    await section.getByText('Bright 15 ft · total radius 35 ft',{exact:true}).waitFor();
    await section.getByRole('button',{name:'Undo last change',exact:true}).click();
    assert.deepEqual(await check('spell'),spell);
    await section.getByRole('button',{name:'Edit draft details',exact:true}).click();
    await section.getByLabel('Draft name',{exact:true}).fill('Edited spell draft');
    await section.getByRole('button',{name:'Apply changes',exact:true}).click();
    await section.getByText('Edited spell draft',{exact:true}).waitFor();
    await section.getByLabel('New effect template',{exact:true}).selectOption('damage');
    await section.getByRole('button',{name:'Add effect',exact:true}).click();
    await section.getByText('6 cards · 3 partial previews · 3 manual review',{exact:true}).waitFor();
    await section.getByRole('button',{name:'Edit card 6',exact:true}).click();
    await section.getByLabel('Damage dice',{exact:true}).fill('2d8');
    await section.getByText('Assignments, costs and linked resources',{exact:true}).click();
    await section.getByLabel('Terms (JSON)',{exact:true}).fill('{"amount":"2","unit":"Charges"}');
    await section.getByRole('button',{name:'Apply changes',exact:true}).click();
    await section.getByRole('button',{name:'Move card 6 up',exact:true}).click();
    const editedDownload=page.waitForEvent('download');
    await section.getByRole('button',{name:'Download creator draft'}).click();
    const editedFile=await (await editedDownload).path();
    const edited=JSON.parse(readFileSync(editedFile,'utf8')).draft;
    assert.equal(edited.name,'Edited spell draft');
    assert.deepEqual(edited.blocks.slice(0,4),blocks.slice(0,4));
    assert.deepEqual(edited.blocks[4],{sourceKey:'custom',operation:'damage',when:'activation',params:{dice:'2d8',type:'fire'},terms:{amount:'2',unit:'Charges'}});
    assert.deepEqual(edited.blocks[5],blocks[4]);
    await input.setInputFiles(editedFile);
    await section.getByText('Edited spell draft',{exact:true}).waitFor();
    await section.getByRole('button',{name:'Remove card 5',exact:true}).click();
    await section.getByText('5 cards · 3 partial previews · 2 manual review',{exact:true}).waitFor();
    await section.getByRole('button',{name:'New spell draft',exact:true}).click();
    await section.getByText('Untitled spell',{exact:true}).waitFor();
    assert.equal(await section.locator('article').count(),0);
    await section.getByRole('button',{name:'Undo last change',exact:true}).click();
    await section.getByText('Edited spell draft',{exact:true}).waitFor();
    await section.getByRole('button',{name:'Clear preview'}).click();
    assert.equal(await section.locator('article').count(),0);
    assert.deepEqual([...new Set(await page.evaluate(()=>window.__creatorProbeCalls))].sort(),['from:spells_catalog','rpc:is_admin']);
    await page.goto(origin+'/admin/__creator_spell_probe?nonadmin=1',{timeout:120000});
    await page.getByText('Admin access is required.').waitFor();
    assert.equal(await section.count(),0);
    assert.deepEqual([...new Set(await page.evaluate(()=>window.__creatorProbeCalls))],['rpc:is_admin']);
    await page.goto(origin+'/__creator_item_probe',{timeout:120000});
    const build=page.getByRole('button',{name:'Build Variant',exact:true});
    await build.waitFor();
    await build.click();
    await page.locator('.modal').waitFor({state:'hidden'});
    const before=JSON.parse(await page.locator('output').textContent());
    assert.equal(before.selected.id,'fixture-axe');
    await page.getByRole('button',{name:'Reopen'}).click();
    await upload('item');
    assert.deepEqual(await check("item"),spell);
    await section.getByRole('button',{name:'Edit card 1',exact:true}).click();
    await section.getByLabel('Bright light (ft)',{exact:true}).fill('12');
    await section.getByRole('button',{name:'Apply changes',exact:true}).click();
    await section.getByText('Bright 12 ft · total radius 32 ft',{exact:true}).waitFor();
    await section.getByRole('button',{name:'Undo last change',exact:true}).click();
    assert.deepEqual(await check("item"),spell);
    await upload('potion');
    assert.deepEqual(await check("potion"),spell);
    await upload('spell');
    await section.getByRole('alert').filter({hasText:'Previous preview retained'}).waitFor();
    await section.getByLabel('New draft kind',{exact:true}).selectOption('potion');
    await section.getByRole('button',{name:'New draft',exact:true}).click();
    await section.getByText('Untitled potion',{exact:true}).waitFor();
    await section.getByLabel('New effect template',{exact:true}).selectOption('heal');
    await section.getByRole('button',{name:'Add effect',exact:true}).click();
    await section.getByRole('button',{name:'Edit card 1',exact:true}).click();
    await section.getByLabel('Healing dice',{exact:true}).fill('3d6');
    await section.getByRole('button',{name:'Apply changes',exact:true}).click();
    const potionDownload=page.waitForEvent('download');
    await section.getByRole('button',{name:'Download creator draft'}).click();
    const potion=JSON.parse(readFileSync(await (await potionDownload).path(),'utf8')).draft;
    assert.equal(potion.kind,'potion');
    assert.equal(potion.activation.trigger,'drink');
    assert.equal(potion.blocks[0].params.dice,'3d6');
    await build.click();
    await page.locator('.modal').waitFor({state:'hidden'});
    assert.deepEqual(JSON.parse(await page.locator('output').textContent()),before);
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    console.log('PASS mounted spell admin and magic variant builder: display parity, blank drafts, typed card edits, dependency refusals, malformed input retention, undo, edited export/import, wrong-kind and non-admin isolation, unchanged build payload and no external requests.');
  } finally {await browser.close();}
}
