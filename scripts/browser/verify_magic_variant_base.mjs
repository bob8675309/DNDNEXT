// Generate a disposable Pages Router host with the actual admin JSX and callback.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
if (process.argv.includes("--prepare")) {
  const jsx = readFileSync("pages/admin.js","utf8").match(/<VariantBuilder\s[\s\S]*?\n        \/>/)[0];
  writeFileSync("pages/__variant_probe.jsx", `
import {useState,useEffect} from "react";
import {loadVariantPacks} from "../utils/magicVariantCatalog.mjs";
import VariantBuilder from "../components/MagicVariantBuilder";
import {classifyUi} from "../utils/itemsIndex";
const itemsWithUi = [
  {id:"axe", name:"Axe", dmgType:"S", dmg1:"1d12", weight:7, __cls:{uiType:"Melee Weapon"}},
  {id:0, name:"Chakram", dmg1:"1d6", weight:1, __cls:{uiType:"Melee Weapon"}},
  {id:"shield", name:"Shield", ac:2, __cls:{uiType:"Shield"}}
];
export default function Probe(){
  const [showBuilder,setShowBuilder]=useState(true);
  const [staged,setStagedCustom]=useState(null);
  const selected=itemsWithUi[0];
  const [magicVariants,setVariants]=useState(null);
  const [missingPacks,setMissing]=useState([]);
  useEffect(()=>{
    window.loadPacks=async()=>{
      const result=await loadVariantPacks();
      setVariants(result.variants);
      setMissing(result.unavailable);
    };
    return ()=>{delete window.loadPacks;};
  },[]);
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
    await page.addInitScript(()=>{window.__MAGIC_VARIANTS__=[{name:"Stale Global",key:"stale"}];});
    await page.goto(origin+"/__variant_probe",{timeout:90000});
    const modal=page.locator(".modal");
    const base=modal.locator("select").first();
    const build=modal.getByRole("button",{name:"Build Variant",exact:true});
    const slotA=page.getByLabel("Variant A",{exact:true});
    const slotB=page.getByLabel("Variant B",{exact:true});
    await page.waitForFunction(()=>typeof window.loadPacks==="function");
    assert.equal(await slotA.locator("option").count(),1);
    await page.evaluate(()=>window.loadPacks());
    await slotA.locator('option[value="vorpal"]').waitFor({state:"attached"});
    assert.equal(await slotA.locator('option[value="stale"]').count(),0);
    await base.selectOption({label:"Chakram"});
    await modal.getByText(/1d6/).first().waitFor();
    await build.click();
    await modal.waitFor({state:"hidden"});
    const row=JSON.parse(await page.locator("output").textContent());
    assert.deepEqual([row.baseId,row.base_item.name,row.dmg1,row.card_payload.weight],[0,"Chakram","1d6",1]);
    await page.getByRole("button",{name:"Reopen",exact:true}).click();
    await base.waitFor();
    assert.equal(await base.locator("option:checked").textContent(),"Axe");
    const bonus=page.getByLabel("Bonus",{exact:true});
    await bonus.selectOption("3");
    await slotA.selectOption("vorpal");
    await bonus.selectOption("1");
    assert.ok(await build.isDisabled());
    await slotA.selectOption("enspell_weapon");
    assert.ok(await build.isDisabled());
    const level=page.getByLabel("Variant A option",{exact:true});
    assert.equal(await level.locator('option[value="0"]').textContent(),"0");
    await level.selectOption("0");
    await slotB.selectOption("vicious");
    await page.getByLabel("Material",{exact:true}).selectOption("silvered");
    await modal.getByRole("button",{name:/Blend Description/}).click();
    await build.click();
    await modal.waitFor({state:"hidden"});
    const second=JSON.parse(await page.locator("output").textContent());
    assert.deepEqual([second.variantAKey,second.variantAOption,second.variantBKey,second.material,second.bonus,second.rarity],
      ["enspell_weapon","0","vicious","silvered",1,"Rare"]);
    assert.equal(second.bonusWeapon,1);
    assert.equal(second.card_payload.bonusWeapon,1);
    assert.equal(second.dmg1,"1d12");
    assert.ok(second.flavor.length>10);
    assert.match(second.entries.join(" "),/DC 13/);
    assert.match(second.entries.join(" "),/attack bonus \+5/);
    await page.getByRole("button",{name:"Reopen",exact:true}).click();
    await modal.getByRole("button",{name:/^shield$/i}).click();
    assert.equal(await base.locator("option:checked").textContent(),"Shield");
    assert.equal(await slotA.locator('option[value="vicious"]').count(),0);
    assert.equal(await slotA.locator('option[value="shield_resistance"]').count(),1);
    await modal.getByRole("button",{name:/^armor$/i}).click();
    assert.equal(await build.isDisabled(),true);
    assert.equal(await base.isDisabled(),true);
    assert.deepEqual(errors,[]);
    console.log("PASS delayed packs, stale global isolation, +3 guard, level 0, dual variants, silvered material, blended text and rarity");
    console.log("PASS actual modal selection, preview, admin staging, reopen, category and empty tab");
  } finally { await browser.close(); }
}
