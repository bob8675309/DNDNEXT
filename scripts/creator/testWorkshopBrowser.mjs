// Run with the external BrowserTesting directory as argv[2]. No hosted data.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { plans } from './spellPlans.mjs';

const dir=mkdtempSync(join(tmpdir(),'creator-preview-'));
try{
  const input=join(dir,'fixture.json'),output=join(dir,'preview.html');
  const rows=Object.keys(plans).map(spell_key=>{
    const [slug,source]=spell_key.split('|');
    return {slug,source,spell_key,name:slug,description:'Synthetic preview record.',
      components_v:true,components_s:true,components_m:true,
      material_component:{text:spell_key==='revivify|XPHB'?'fixture 300 GP':'fixture 100 GP'}};
  });
  writeFileSync(input,JSON.stringify(rows));
  execFileSync(process.execPath,[fileURLToPath(new URL('./buildWorkshop.mjs',import.meta.url)),input,output]);
  if(process.argv[2]==='--fixture-only'){
    assert.ok(readFileSync(output,'utf8').includes('function previewStages('));
    console.log('Synthetic build passed. Browser skipped.');
  }else{
    const {chromium}=createRequire(resolve(process.argv[2]||'.','package.json'))('playwright-core');
    const browser=await chromium.launch();
    try{
      const page=await browser.newPage({viewport:{width:390,height:844}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(5000);
      await page.goto(pathToFileURL(output).href);
      const panel=page.locator('#draft details');
      const click=name=>panel.getByRole('button',{name,exact:true}).click();
      async function start(filter,key,kind){
        const [slug,source]=key.split('|');
        await page.locator('#filter').selectOption({label:filter});
        await page.locator('#search').fill(slug);
        await page.locator('#list').getByRole('button',{name:'◆ '+slug+' · '+source,exact:true}).click();
        await page.locator('#reference').getByRole('button',{name:'New '+kind,exact:true}).click();
        await panel.locator('summary').click();
      }
      async function exported(){
        const pending=page.waitForEvent('download');
        await page.locator('#out').click();
        const download=await pending;
        return JSON.parse(readFileSync(await download.path(),'utf8'));
      }
      await start('Staged effects','curse-of-damned-aging|GRIMHOLLOWPG24','potion');
      const before=await exported();
      assert.equal(before.kind,'potion');
      for(let i=0;i<4;i++)await click('Confirm event');
      assert.match(await panel.innerText(),/Body Snatcher/);
      assert.deepEqual(await exported(),before);
      await click('Undo');
      assert.match(await panel.innerText(),/rapidAging/);
      await click('Reset');
      assert.match(await panel.innerText(),/Finish long rest/);
      await start('Cumulative saves','flesh-to-stone|XPHB','spell');
      assert.match(await panel.innerText(),/Failures 1\/3/);
      assert.equal((await exported()).blocks.find(b=>b.params.track).params.track.opening,'count');
      for(const roll of ['pass','fail','pass','fail'])await click(roll);
      assert.match(await panel.innerText(),/Petrify/);
      await click('Undo');
      await click('pass');
      assert.match(await panel.innerText(),/End spell/);
      await start('Healing preview','cure-wounds|XPHB','item');
      await panel.getByLabel('Test level').fill('2');
      await panel.getByLabel('Modifier').fill('3');
      await panel.getByLabel('Dice total').fill('12');
      assert.match(await panel.innerText(),/10 HP restored · 5 excess/);
      assert.equal((await exported()).kind,'item');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.locator('#filter').selectOption({label:'Base plans'});
      await page.locator('#search').fill('weave-numen');
      await page.locator('#list').getByRole('button',{name:'◆ weave-numen · GRIMHOLLOWPG24',exact:true}).click();
      const reference=page.locator('#reference');
      await reference.locator('select').selectOption({label:'Interrupt'});
      await reference.getByRole('button',{name:'New item',exact:true}).click();
      const interrupt=await exported();
      assert.equal(interrupt.kind,'item');
      assert.deepEqual(interrupt.blocks.map(b=>b.operation),['pool','interrupt']);
      assert.equal(interrupt.blocks[0].params.threads,13);
      assert.deepEqual(interrupt.dependencyWarnings,[]);
      assert.equal(interrupt.componentPreview,undefined);
      const newDraft=kind=>reference.getByRole('button',{name:'New '+kind,exact:true}).click();
      await newDraft('potion');
      assert.equal((await exported()).componentPreview,undefined);
      await newDraft('spell');
      const ordinary=page.locator('#ordinary'), expensive=page.locator('#expensive');
      const summary=page.locator('#materialSummary');
      assert.equal(await ordinary.isChecked(),false);
      assert.equal(await expensive.isChecked(),true);
      assert.match(await summary.innerText(),/100 GP waived/);
      const original=await exported();
      assert.deepEqual(original.componentPreview.effectiveComponents,['v','s']);
      await ordinary.check();
      assert.match(await summary.innerText(),/100 GP required/);
      assert.deepEqual((await exported()).activation,original.activation);
      await expensive.uncheck();
      await page.locator('#search').fill('revivify');
      await page.locator('#list').getByRole('button',{name:'◆ revivify · XPHB',exact:true}).click();
      await newDraft('spell');
      assert.match(await summary.innerText(),/300 GP waived/);
      await ordinary.uncheck();
      assert.equal((await exported()).componentPreview.status,'waived');
      await expensive.check();
      assert.deepEqual((await exported()).componentPreview.effectiveComponents,['v','s','m']);
      const activation=page.locator('#draft textarea').first();
      await activation.fill('{');
      assert.match(await summary.innerText(),/Fix draft JSON/);
      await activation.fill(JSON.stringify(original.activation));
      assert.match(await summary.innerText(),/100 GP waived/);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      page.once('dialog',dialog=>dialog.accept());
      await page.locator('#search').fill('circle-of-scarlet');
      await page.locator('#list').getByRole('button',{name:'◆ circle-of-scarlet · GRIMHOLLOWPG24',exact:true}).click();
      await newDraft('potion');
      const review=page.locator('#costReview');
      assert.deepEqual((await exported()).diceReview,[]);
      const first=page.locator('#draft article').first();
      const params=first.locator('textarea').first();
      const originalDice=await params.inputValue();
      await params.fill('{"spend":7}');
      assert.match(await review.innerText(),/reservation changed/);
      await params.fill(originalDice);
      assert.equal(await review.textContent(),'');
      await first.getByRole('button',{name:'Remove',exact:true}).click();
      const partial=await exported();
      assert.ok(partial.dependencyWarnings.length);
      assert.ok(partial.diceReview.some(f=>f.reason==='missing earlier reservation'));
      assert.ok(partial.diceReview.some(f=>f.reason==='review omitted casting cost'));
      assert.equal(partial.blocks.length,4);
      const addDice=reference.getByRole('button',{name:'Add to draft',exact:true}).first();
      await addDice.click();
      await addDice.click();
      assert.match(await review.innerText(),/duplicate cost/);
      assert.equal((await exported()).blocks.length,6);
      page.once('dialog',dialog=>dialog.accept());
      async function resourceDraft(slug,source,kind){
        await page.locator('#search').fill(slug);
        await page.locator('#list').getByRole('button',{name:'◆ '+slug+' · '+source,exact:true}).click();
        await newDraft(kind);
        return (await exported()).resourceReview;
      }
      const target=await resourceDraft('wither-and-bloom','SCC','potion');
      assert.equal(target[0].category,'targetDice');
      assert.ok((await review.innerText()).includes(target[0].message));
      const costs=await resourceDraft('create-homunculus','XGE','item');
      assert.deepEqual(costs.map(f=>f.category),['damage','maximum']);
      const sacrifice=await resourceDraft('phoenix-flames','GRIMHOLLOWPG24','spell');
      assert.equal(sacrifice[0].category,'sacrifice');
      await first.locator('textarea').first().fill('{}');
      assert.match(await review.innerText(),/Edited card/);
      await addDice.click();
      const repeated=(await exported()).resourceReview;
      assert.equal(repeated[0].edited,true);
      assert.equal(repeated[1].repeated,true);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      for(const [kind,actor] of [['spell','Caster'],['item','Item user'],['potion','Drinker']]){
        page.once('dialog',dialog=>dialog.accept());
        await newDraft(kind);
        const originalDraft=await exported();
        const card=page.locator('#draft article').nth(1);
        await card.getByRole('button',{name:'Set payer, recipient and timing'}).click();
        const controls=card.locator('.assignment');
        await controls.getByLabel('Payer').selectOption({label:actor});
        assert.ok((await exported()).assignmentReview[0].issues.length);
        await controls.getByLabel('Effect recipient').selectOption({label:'Selected target'});
        await controls.getByLabel('Payment timing').selectOption({label:'On trigger'});
        const field=name=>controls.getByLabel(name,{exact:true});
        await field('Base amount').fill('2');
        assert.ok((await exported()).termReview[0].issues.length);
        await field('Resource unit').selectOption({label:'Charges'});
        await field('Increase for each').selectOption({label:'Additional target'});
        await field('Amount per increase').fill('3');
        await field('Maximum amount').fill('6');
        await field('Required consent').selectOption({label:'Both'});
        await field('Maximum uses').fill('2');
        await field('Reset interval').selectOption({label:'Long rest'});
        assert.match(await review.innerText(),/2 → 5 → 6 Charges/);
        await card.getByRole('button',{name:'Move up',exact:true}).click();
        const moved=await exported();
        assert.deepEqual(moved.termReview[0].examples,[2,5,6]);
        assert.equal(moved.termReview[0].position,0);
        assert.equal(moved.blocks[0].terms.consent,'Both');
        assert.equal(moved.blocks[0].terms.period,'Long rest');
        assert.deepEqual(moved.assignmentReview,[{position:0,issues:[]}]);
        assert.deepEqual(moved.blocks[0].assignment,{payer:actor,recipient:'Selected target',timing:'On trigger'});
        assert.deepEqual(moved.blocks[0].params,originalDraft.blocks[1].params);
        await first.getByRole('button',{name:'Restore source rules'}).click();
        assert.deepEqual((await exported()).assignmentReview,[]);
        assert.deepEqual((await exported()).termReview,[]);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      }
      assert.deepEqual(errors,[]);
      console.log('Chromium workshop previews and exports passed.');
    }finally{await browser.close()}
  }
}finally{rmSync(dir,{recursive:true,force:true})}
