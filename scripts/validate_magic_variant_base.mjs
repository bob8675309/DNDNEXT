// Exercise the real JSX callbacks without rendering or opening a database connection.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const read = path => readFileSync(path, "utf8");
const modal = read("components/MagicVariantBuilder.js");
const admin = read("pages/admin.js");
const assign = read("components/AssignItemButton.js");
const handle = modal.match(/function handleBuild\(\) \{[\s\S]*?\n  \}/)[0];
const callback = admin.match(/onBuild=\{([\s\S]*?\n          \})\}/)[1];
const extract = assign.match(/function extractCardPayload\(it\) \{[\s\S]*?\n  \}/)[0];
const axe = {id:"axe", name:"Axe", dmg1:"1d12", weight:7, image:"axe.png"};
const disk = {id:0, name:"Chakram", dmg1:"1d6", dmg2:"1d8", dmgType:"S", range:"20/60",
  property:["T"], mastery:["Nick"], cost:5, weight:1, source:"Synthetic", img:"disk.png"};
function stage(selected, base) {
  let result;
  const onBuild = runInNewContext("(" + callback + ")", {
    selected, itemsWithUi:[axe,disk], classifyUi:()=>({}), setShowBuilder:()=>{},
    setStagedCustom: row => { result = row; }
  });
  runInNewContext(handle + "\nhandleBuild()", {
    base, issue:'', onBuild, composedName:"Test +1", preview:{rarity:"rare", lines:["preview"]},
    tab:"thrown", bonus:1, materialKey:"silvered", selA:{name:"A",key:"a"}, selB:{name:"B",key:"b"},
    selAOpt:"first", selBOpt:"second", blended:"story", statDamage:"1d6 + 1", statRange:"20/60",
    statProps:"Thrown", statAC:""
  });
  return result;
}
for (const selected of [axe, disk, null]) {
  const staged = stage(selected, disk);
  const payload = runInNewContext(extract + "\nextractCardPayload(staged)", {staged});
  for (const row of [staged, staged.card_payload, JSON.parse(JSON.stringify(payload))]) {
    for (const key of ["dmg1","dmg2","dmgType","range","weight","cost","source"])
      assert.equal(row[key], disk[key], key + " must follow the modal selection");
    assert.equal(row.baseId, disk.id);
    assert.equal(row.base_item.id, disk.id);
    assert.equal(row.image_url, disk.img);
    assert.equal(row.property[0],"T");
    assert.equal(row.mastery[0],"Nick");
    assert.equal(row.damageText,"1d6 + 1");
    assert.equal(row.material,"silvered");
    assert.equal(row.variantAOption,"first");
    assert.equal(row.variantBOption,"second");
    assert.equal(row.flavor,"story");
  }
}
assert.equal(stage(axe,null),undefined);
console.log("PASS matching, different and absent outer selection, unavailable modal base and serialized assignment payload");

const resolve = runInNewContext(modal.match(/function resolveVariantBase[\s\S]*?\n\}/)[0] + "\nresolveVariantBase");
const refreshed = {...disk, weight:2};
assert.equal(resolve([axe, refreshed], disk), refreshed);
assert.equal(resolve([axe], disk), axe);
assert.equal(resolve([], disk), null);
assert.equal(resolve([disk, axe], null), disk);
assert.equal(resolve([axe, disk], {...disk, id:undefined, _id:0}), disk);
const duplicate = {...disk};
assert.equal(resolve([disk, duplicate], duplicate), duplicate);
assert.match(admin, /key=\{showBuilder \? "open" : "closed"\}/);
assert.match(modal, /if \(k !== tab\) setChosenBase\(null\)/);
assert.equal(stage(axe, {...disk}), undefined);
console.log("PASS refreshed catalog, numeric IDs, duplicate choices, stale objects, tab and reopen wiring");
