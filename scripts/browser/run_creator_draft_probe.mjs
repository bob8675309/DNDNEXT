// Run from a dedicated detached worktree; not the main checkout.
// Requires npm ci, Node 22+, and the owner's existing external Playwright tools.
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {createServer} from 'node:net';
import {existsSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','--abbrev-ref','HEAD'),'HEAD');
assert.notEqual(git('rev-parse','--git-dir'),git('rev-parse','--git-common-dir'));
assert.equal(git('status','--porcelain'),'');
const tools=process.argv[2]||'C:\\Development\\Tools\\BrowserTesting';
const env={...process.env,DNDNEXT_CREATOR_PROBE:'1',NEXT_PUBLIC_CREATOR_DRAFT_PREVIEW:'1',
 NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:54321',NEXT_PUBLIC_SUPABASE_ANON_KEY:'synthetic-build-only'};
// A stale process on the fixed fixture port must not be mistaken for our server.
await new Promise((ok,fail)=>{
 const probe=createServer();probe.once('error',fail);
 probe.listen(3189,'127.0.0.1',()=>probe.close(ok));
});
assert.ok(existsSync('node_modules/next/dist/bin/next'),'Run npm ci in the disposable worktree first.');
const run=(script,...args)=>execFileSync(process.execPath,[script,...args],{stdio:'inherit',env});
console.log('Creator integration probe',git('rev-parse','HEAD'),process.version);
run('scripts/validate_creator_draft.mjs');
run('scripts/validate_creator_draft_edit.mjs');
run('scripts/validate_creator_effect_preview.mjs');
run('scripts/browser/verify_creator_draft_preview.mjs','--prepare');
const child=spawn(process.execPath,[resolve('node_modules/next/dist/bin/next'),'dev','--webpack','-H','127.0.0.1','-p','3189'],{env,stdio:'inherit'});
try {
 let ready=false;
 for(let i=0;i<90;i++){
   if(child.exitCode!==null)throw Error('Fixture server exited.');
   try {const r=await fetch('http://127.0.0.1:3189/admin/__creator_spell_probe',{signal:AbortSignal.timeout(2500)});if(r.ok){ready=true;break;}} catch {}
   await delay(1000);
 }
 assert.ok(ready,'Fixture server did not become ready.');
 run('scripts/browser/verify_creator_draft_preview.mjs',tools);
 console.log('PASS creator integration probe');
} finally {
 if(child.exitCode===null){
   if(process.platform==='win32'){
     try{execFileSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore'})}catch{child.kill()}
   }else child.kill('SIGTERM');
 }
}
