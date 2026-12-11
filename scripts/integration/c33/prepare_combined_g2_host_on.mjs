// C33 G2 host-ON successor: derive from the accepted host-OFF generator,
// preserving every original test. Only scratch fixture and browser witnesses
// are added. Never imported by application or run against hosted services.
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import {execFileSync} from "node:child_process";
const env=process.env;
for(const [k,v] of Object.entries({CI:"true",GITHUB_ACTIONS:"true",PGHOST:"127.0.0.1",PGPORT:"54322",PGUSER:"postgres",PGDATABASE:"postgres",DNDNEXT_C34_LOCAL_CONFIRM:"DISPOSABLE_LOCAL_GOTRUE_PG17_ONLY"}))assert.equal(env[k],v,k);
assert.notEqual(env.VERCEL,"1");
const pins={
 "scripts/integration/c33/prepare_combined_g2_signed.mjs":"5446abede8345dce00dddecf92659b08750d81f2",
 "scripts/integration/c33-canonical/profile-role-fixture.sql":"de08c69ee8c0f84aa3051900ec6dbb126f63ddc3",
 "components/C33NpcProfileHost.js":"0beaa1ea02768a836e6698ec259a4e33ad74493d",
 "utils/c33ManagerWrite.js":"c9aebc51aa75119d54b6e92c231fcaa70b692619",
 "utils/c33ProfileCandidate.js":"3aa0f5ff63b06c26741ffcc219ecbd6611970d2a",
 "components/GlobalNpcProfileOverlay.js":"f96f98dbc91b8e3fc445ff09368e39eb1d1da1ff",
 "components/c34/DiscoveredProgressionIntel.jsx":"9dcb19a057680dc5b987449373185d4570d29bf6"
};
const hash=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
for(const [p,s] of Object.entries(pins))assert.equal(hash(fs.readFileSync(p)),s,p);
const base="scripts/integration/c34/.c33-combined-g2-signed.mjs",out="scripts/integration/c34/.c33-combined-g2-host-on.mjs";
assert.ok(!fs.existsSync(base)&&!fs.existsSync(out));
execFileSync(process.execPath,["scripts/integration/c33/prepare_combined_g2_signed.mjs","--write"],{stdio:"inherit"});
try{
 let runner=fs.readFileSync(base,"utf8");
 const replace=(a,b)=>{assert.equal(runner.split(a).length,2,"Host join anchor drift: "+a);runner=runner.replace(a,b);};
 // Original RED still exercises the prior host-OFF path; only the transformed
 // candidate boot enables the actual canonical host and disables other features.
 replace('NEXT_PUBLIC_C33_PROFILE_CANDIDATE:"0",','NEXT_PUBLIC_C33_PROFILE_CANDIDATE:overlaid?"disposable":"0",NEXT_PUBLIC_C33_PROGRESSION_READER:"0",NEXT_PUBLIC_C33_INVENTORY_WRITER:"0",NEXT_PUBLIC_C33_COMMERCE:"0",NEXT_PUBLIC_C33_STOCK_WRITER:"0",NEXT_PUBLIC_C33_SHEET_EQUIPMENT:"0",NEXT_PUBLIC_C33_FORGE_EQUIPMENT:"0",');
 const fixture=fs.readFileSync("scripts/integration/c33-canonical/profile-role-fixture.sql","utf8");
 function slice(a,b){assert.equal(fixture.split(a).length,2,a);assert.equal(fixture.split(b).length,2,b);const i=fixture.indexOf(a),j=fixture.indexOf(b,i);assert.ok(j>i);return fixture.slice(i,j);}
 const role=slice("CREATE TABLE public.user_profiles","-- Minimal disposable read-side tables");
 const discoveries=slice("CREATE TABLE private.c34_t46_progression_discoveries","\nCOMMIT;");
 const setup=[
  'assert.equal(sql("SELECT to_regclass(\'public.user_profiles\') IS NULL AND to_regclass(\'private.test_admins\') IS NOT NULL AND to_regclass(\'private.character_creator_attribution\') IS NOT NULL AND to_regprocedure(\'public.get_npc_profile_visible_v1(uuid)\') IS NOT NULL AND to_regclass(\'public.class_catalog\') IS NOT NULL AND to_regclass(\'public.character_progression\') IS NOT NULL"),"t");',
  'sql('+JSON.stringify("BEGIN;\n"+role+"\n"+discoveries+"\nCOMMIT;") + ');',
  'for(const [name,who] of Object.entries(actors))sql("INSERT INTO public.user_profiles(id,role) VALUES("+q(who.id)+","+lit(name==="GM"?"gm":"player")+")");',
  // Trusted synthetic provenance ONLY, not a production backfill or creation test.
  'const privateStory="C33_HOST_ON_OWNER_STORY_"+randomUUID();',
  'sql("INSERT INTO private.character_creator_attribution(character_id,creator_user_id) VALUES("+q(pcOwner)+","+q(actors.OWNER.id)+")");',
  'sql("INSERT INTO public.character_backstory_secrets(character_id,secret_text) VALUES("+q(pcOwner)+","+lit(privateStory)+")");',
  'console.log("PASS C33G2-HOST-FIXTURE: source-locked role/discovery functions on existing reduced Forge tables, synthetic owner Story only");'
 ].join("\n");
 replace('sql("NOTIFY pgrst,\'reload schema\'");\nconst sheetBefore=originalFingerprint();',setup+'\nsql("NOTIFY pgrst,\'reload schema\'");\nconst sheetBefore=originalFingerprint();');
 // Genuine mounted selected-character surface in addition to the inherited
 // toolbar checks. An RPC response must not be mistaken for rendered authority.
 const roleCases=[
  '  const storyCheck=p.page.waitForResponse(r=>r.url().endsWith("/rest/v1/rpc/can_edit_creator_backstory_v1"),{timeout:50000});',
  '  await p.call("open");',
  '  const host=p.page.getByRole("region",{name:"Canonical character profile"});',
  '  await host.getByRole("heading",{name:name==="OWNER"?ownerName:editorName,exact:true}).waitFor({timeout:50000});',
  '  assert.equal(await (await storyCheck).json(),name==="OWNER");',
  '  if(name==="OWNER"){const field=host.getByLabel("Personal history or private motivations");await field.waitFor();assert.equal(await field.inputValue(),privateStory);}',
  '  else assert.equal(await host.getByRole("region",{name:"Private character backstory"}).count(),0);',
  '  assert.equal(await host.getByRole("region",{name:"GM dossier"}).count(),0);',
  '  await host.getByRole("button",{name:"Sheet & Rolls",exact:true}).click();',
  '  const print=host.getByRole("button",{name:"Print Sheet",exact:true});',
  '  if(["EDITOR","OWNER"].includes(name))await print.waitFor({timeout:50000});',
  '  else {await host.getByText("No character sheet is available to this account.",{exact:true}).waitFor();assert.equal(await print.count(),0);}',
  '  assert.equal(p.raw.length,0);',
  '  console.log("PASS C33G2-HOST-ROLE-"+name+": actual selected canonical host, current Sheet and private Story authority");'
 ].join("\n");
 replace('  await p.page.close();\n }\n console.log("PASS T46-GLOBAL-G2-GLOBAL-AUTH:',roleCases+'\n  await p.page.close();\n }\n console.log("PASS T46-GLOBAL-G2-GLOBAL-AUTH:');
 replace(' await revoke.page.locator(panelSelector+" select").waitFor({state:"visible",timeout:50000});',' await revoke.page.locator(panelSelector+" select").waitFor({state:"visible",timeout:50000});\n const revokeHost=revoke.page.getByRole("region",{name:"Canonical character profile"});\n await revokeHost.getByRole("heading",{name:editorName,exact:true}).waitFor();\n await revokeHost.getByRole("button",{name:"Sheet & Rolls",exact:true}).click();\n await revokeHost.getByRole("button",{name:"Print Sheet",exact:true}).waitFor();');
 replace(' await expectCharacter(revoke.page,editorName);\n assert.ok(!(await revoke.page.locator("body").textContent()).includes(secret),',' await expectCharacter(revoke.page,editorName);\n await revokeHost.getByRole("heading",{name:editorName,exact:true}).waitFor();\n await revokeHost.getByRole("button",{name:"Sheet & Rolls",exact:true}).click();\n await revokeHost.getByText("No character sheet is available to this account.",{exact:true}).waitFor();\n assert.equal(await revokeHost.getByRole("button",{name:"Print Sheet",exact:true}).count(),0);\n assert.ok(!(await revoke.page.locator("body").textContent()).includes(secret),');
 replace(' console.log("PASS T46-GLOBAL-G2-SAME-JWT:',' assert.equal(await revokeHost.count(),0);\n console.log("PASS C33G2-HOST-REVOKE: actual mounted Sheet and print evicted on demotion; final revoke removes host");\n console.log("PASS T46-GLOBAL-G2-SAME-JWT:');
 replace(' await expectCharacter(switching.page,ownerName,editorName);\n releaseHeld();',' await expectCharacter(switching.page,ownerName,editorName);\n await switching.call("open");\n const switchHost=switching.page.getByRole("region",{name:"Canonical character profile"});\n await switchHost.getByRole("heading",{name:ownerName,exact:true}).waitFor();\n const switchStory=switchHost.getByLabel("Personal history or private motivations");\n await switchStory.waitFor();assert.equal(await switchStory.inputValue(),privateStory);\n releaseHeld();');
 replace(' await switching.page.close();',' await switchHost.getByRole("heading",{name:ownerName,exact:true}).waitFor();\n assert.equal(await switchStory.inputValue(),privateStory);\n assert.equal(await switchHost.getByRole("heading",{name:editorName,exact:true}).count(),0);\n await switching.call("logout");await switchHost.waitFor({state:"detached"});\n console.log("PASS C33G2-HOST-ACTOR: delayed prior roster cannot replace actual selected Profile or private Story; logout removes host");\n await switching.page.close();');
 replace(' assert.equal(originalFingerprint(),sheetBefore,"Canonical Sheet mutated by G2");',' assert.equal(originalFingerprint(),sheetBefore,"Canonical Sheet mutated by G2");\n assert.equal(sql("SELECT secret_text FROM public.character_backstory_secrets WHERE character_id="+q(pcOwner)),privateStory,"Private Story mutated by G2");');
 replace('PASS C33G2-COMBINED-BROWSER: source-derived combined successor passed inherited signed role, focus, name and actor tests with loopback host OFF','PASS C33G2-HOST-ON-BROWSER: inherited G2 signed tests and actual host-ON role, revocation and actor witnesses passed');
 assert.ok(runner.includes('NEXT_PUBLIC_C33_PROFILE_CANDIDATE:overlaid?"disposable":"0"'));
 assert.equal(process.argv[2],"--write");
 fs.writeFileSync(out,runner,{flag:"wx"});
}finally{fs.rmSync(base,{force:true});}
