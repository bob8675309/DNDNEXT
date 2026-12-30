// Default route UI contract only. Authorization is tested separately with signed GoTrue.
import assert from "node:assert/strict";
const { chromium } = await import(process.env.C33_PLAYWRIGHT_MODULE);
const origin = "http://127.0.0.1:3185";
const browser = await chromium.launch({executablePath:process.env.C33_BROWSER_CHROME});
try {
  const page = await browser.newPage({viewport:{width:1440,height:1024}});
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ?
    route.continue() : route.abort());
  await page.addInitScript(() => {
    const id="00000000-0000-4000-8000-000000000099";
    const npc={id,kind:"npc",name:"Fixture Archivist",role:"Librarian",status:"alive",tags:[]};
    const user={id:"00000000-0000-4000-8000-000000000098"};
    const writes=window.writes=[];
    const inventory = location.pathname === "/inventory";
    if (inventory) user.user_metadata = {character_name:"Fixture Quartermaster"};
    const session={user};
    window.__sb={
      auth:{getUser:async()=>({data:{user}}),getSession:async()=>({data:{session}}),
        onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
      channel(){return {on(){return this},subscribe(){return this},unsubscribe(){}};},
      removeChannel(){},
      rpc:async(name,args)=>{
        if (inventory && name==="is_admin") return {data:false,error:null};
        if (inventory && name==="wallet_get") return {data:37,error:null};
        if (inventory && name==="wallet_set") writes.push([name,args]);
        if(name==="set_character_secret_v1") writes.push([name,args]);
        return {data:name==="is_admin"?true:[],error:null};
      },
      from(table){
        let data=table==="characters"?[npc]:table==="character_sheets"?[{sheet:{level:1}}]:[];
        let write;
        const query=new Proxy({}, {get(_,key){
          if(key==="then") return resolve=>{
            if(write) writes.push(write);
            resolve({data,error:null});
          };
          return (...args)=>{
            if(key==="eq" && args[0]==="kind" && args[1]!=="npc") data=[];
            if(key==="single" || key==="maybeSingle") data=data[0]||null;
            if(["update","upsert","insert","delete"].includes(key)) write=[table,key,...args];
            if(write && key==="eq") write.push(...args);
            return query;
          };
        }});
        return query;
      }
    };
  });
  await page.goto(origin+"/npcs",{timeout:90000});
  page.setDefaultTimeout(12000);
  await page.getByRole("button",{name:"New NPC",exact:true}).waitFor();
  await page.getByText("Fixture Archivist",{exact:true}).first().click();
  await page.locator(".csheet").getByRole("button",{name:"Edit",exact:true}).click();
  await page.locator('input[value="Librarian"]').fill("Keeper");
  await page.getByText("Secret (optional)",{exact:true}).locator("..").locator("input").fill("Synthetic clue");
  await page.locator(".csheet").getByRole("button",{name:"Done",exact:true}).click();
  await page.locator(".csheet--view").waitFor();
  const writes=await page.evaluate(()=>window.writes);
  const id="00000000-0000-4000-8000-000000000099";
  assert.deepEqual(errors,[]);
  assert.deepEqual(writes.map(row=>row[0]),["characters","set_character_secret_v1","character_sheets"]);
  const [[,method,patch,key,target],[,secret],[,action,row]]=writes;
  assert.equal(secret.p_secret,"Synthetic clue");
  assert.equal(Object.hasOwn(patch,"secret"),false);
  assert.deepEqual([method,patch.role,key,target],["update","Keeper","id",id]);
  assert.deepEqual([secret.p_character_id,action,row.character_id],[id,"upsert",id]);
  assert.equal(await page.getByLabel("NPC manager Profile reader").count(),0);
  console.log("PASS C33 default /npcs roster, edit, save and selected NPC binding with synthetic transport");

  await page.goto(origin+"/inventory",{timeout:90000});
  const owner = page.getByRole("heading",{level:1,name:"Fixture Quartermaster",exact:true});
  await owner.waitFor();
  await owner.locator("..").getByText("GP: 37",{exact:true}).waitFor();
  await page.getByRole("heading",{level:2,name:"Trade Requests",exact:true}).waitFor();
  const bench = page.getByRole("region",{name:"Fixture Quartermaster inventory equipment workbench"});
  await bench.waitFor();
  await bench.getByText("No carried items match this filter.",{exact:true}).waitFor();
  // equipment-clean-overrides.css hides the superseded grid.
  assert.equal(await page.getByRole("heading",{name:"Inventory List",exact:true}).count(),0);
  assert.equal(await page.getByText("Wallet GP",{exact:true}).count(),0);
  assert.deepEqual(await page.evaluate(()=>window.writes),[]);
  assert.deepEqual(errors,[]);
  console.log("PASS C33 default /inventory own wallet, trades, empty list and no admin wallet controls with synthetic transport");
} finally {
  await browser.close();
}
