import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
const { chromium } = createRequire(join(process.env.RUNNER_TEMP, 'forge-tools', 'index.js'))('playwright-core');
const source = name => readFileSync('components/' + name + '.js', 'utf8');
const expression = source('NpcForgeClassGuideModel').match(/catalogReady: ([^,\n]+),/)[1];
assert.match(source('NpcForgeClassGuide'), /data-class-catalog-ready=\{model\.catalogReady\}/);
for (const [selectedClass,loadedId,expected] of [[null,'',false],[{id:'a'},'',false],[{id:'a'},'b',false],[{id:'a'},'a',true],[{id:7},'7',true]]) {
  assert.equal(runInNewContext(expression,{selectedClass,loadedId}),expected);
}
console.log('PASS class readiness for empty, pending, stale, current and numeric selections');
const modal = source('NewNpcModalV3Refined');
const start = modal.indexOf('function closeCompletedChoiceOnOutsidePointer');
const end = modal.indexOf('document.addEventListener("pointerdown", closeCompletedChoiceOnOutsidePointer, true);',start);
assert.ok(start>0 && end>start);
const handler = modal.slice(start,end);
const old = handler.replace(/^.*npc-forge-footer.*$/m,'');
assert.notEqual(handler,old);
const browser = await chromium.launch({executablePath:process.env.CHROME,headless:true});
try {
  for (const [code,expected] of [[old,0],[handler,1]]) {
    const page = await browser.newPage();
    await page.route('**/*',route=>route.abort());
    await page.setContent('<main><details open class="npc-forge-species-fact-choice is-complete"><summary>Done</summary><div style="height:130px">Choice</div></details><footer class="npc-forge-footer"><button><span>Continue</span></button></footer></main><button id="outside" style="position:fixed;right:0;top:0">Outside</button>');
    await page.addScriptTag({content:'const modalRef={current:document.querySelector("main")}; window.count=0; document.querySelector("main button").onclick=()=>window.count++; '+code+'document.addEventListener("pointerdown",closeCompletedChoiceOnOutsidePointer,true);'});
    await page.locator('span').click();
    assert.equal(await page.evaluate(()=>window.count),expected);
    assert.equal(await page.locator('details').evaluate(d=>d.open),Boolean(expected));
    await page.locator('#outside').click();
    assert.equal(await page.locator('details').evaluate(d=>d.open),false);
    await page.close();
  }
  console.log('PASS unguarded click lost, guarded click delivered once, outside collapse preserved');
} finally { await browser.close(); }
