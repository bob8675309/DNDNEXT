// Generate a disposable Pages Router host with the actual admin JSX and callback.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
if (process.argv.includes("--prepare")) {
  const jsx = readFileSync("pages/admin.js","utf8").match(/<VariantBuilder\s[\s\S]*?\n        \/>/)[0];
  writeFileSync("pages/__variant_probe.jsx", `
import {useState} from "react";
import VariantBuilder from "../components/MagicVariantBuilder";
import {classifyUi} from "../utils/itemsIndex";
const itemsWithUi = [
  {id:"axe", name:"Axe", dmg1:"1d12", weight:7, __cls:{uiType:"Melee Weapon"}},
  {id:0, name:"Chakram", dmg1:"1d6", weight:1, __cls:{uiType:"Melee Weapon"}},
  {id:"shield", name:"Shield", ac:2, __cls:{uiType:"Shield"}}
];
export default function Probe(){
  const [showBuilder,setShowBuilder]=useState(true);
  const [staged,setStagedCustom]=useState(null);
  const selected=itemsWithUi[0], magicVariants=[];
  return <><button onClick={()=>setShowBuilder(true)}>Reopen</button>
    <output>{JSON.stringify(staged)}</output>${jsx}</>;
}`, {flag:"wx"});
} else {
  const {chromium}=await import(process.env.PLAYWRIGHT_MODULE);
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try {
    const origin="http://127.0.0.1:3187";
    const page=await browser.newPage();
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/*",r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    await page.goto(origin+"/__variant_probe",{timeout:90000});
    const modal=page.locator(".modal");
    const base=modal.locator("select").first();
    const build=modal.getByRole("button",{name:"Build Variant",exact:true});
    await base.selectOption({label:"Chakram"});
    await modal.getByText(/1d6/).first().waitFor();
    await build.click();
    await modal.waitFor({state:"hidden"});
    const row=JSON.parse(await page.locator("output").textContent());
    assert.deepEqual([row.baseId,row.base_item.name,row.dmg1,row.card_payload.weight],[0,"Chakram","1d6",1]);
    await page.getByRole("button",{name:"Reopen",exact:true}).click();
    await base.waitFor();
    assert.equal(await base.locator("option:checked").textContent(),"Axe");
    await modal.getByRole("button",{name:/^shield$/i}).click();
    assert.equal(await base.locator("option:checked").textContent(),"Shield");
    await modal.getByRole("button",{name:/^armor$/i}).click();
    assert.equal(await build.isDisabled(),true);
    assert.equal(await base.isDisabled(),true);
    assert.deepEqual(errors,[]);
    console.log("PASS actual modal selection, preview, admin staging, reopen, category and empty tab");
  } finally { await browser.close(); }
}
