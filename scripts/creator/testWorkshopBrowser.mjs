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
    return {slug,source,spell_key,name:slug,description:'Synthetic preview record.'};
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
      assert.deepEqual(errors,[]);
      console.log('Chromium workshop previews and exports passed.');
    }finally{await browser.close()}
  }
}finally{rmSync(dir,{recursive:true,force:true})}
