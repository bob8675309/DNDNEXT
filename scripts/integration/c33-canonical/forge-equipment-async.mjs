import assert from "node:assert/strict";

export async function verifyForgeEquipmentAsync({
  player, owner, delegate, first, second, next, origin, rpc, armor, dagger,
  row, command, sql, ok, requests, status, button, refresh, signIn, bounded, hold, intercept,
}) {
  const name = "Mounted Forge Mail";
  const refreshButton = () => status(player).getByRole("button", { name: "Refresh equipment" });
  const message = text => status(player).getByText(text, { exact: true });
  const equip = () => button(player, name, "Equip");
  const unequip = () => button(player, name, "Equipped");
  const inventoryPath = id => "/inventory?ownerType=character&ownerId=" + id;
  async function navigate(id) {
    await player.evaluate(path => window.next.router.push(path, undefined, { shallow: true }), inventoryPath(id));
    await player.waitForURL(next + inventoryPath(id));
    await player.getByRole("heading", { name: "Inventory List", exact: true }).waitFor();
  }
  const isSet = (url, request) => url.origin === origin && request.method() === "POST" && url.pathname.endsWith("/" + rpc);
  const isShelf = (url, request) => url.origin === origin && request.method() === "GET" &&
    url.pathname === "/rest/v1/inventory_items" && url.searchParams.get("owner_id") === "eq." + first;
  const settle = () => player.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

  const before = requests.length;
  const pending = Promise.withResolvers(), dispatch = Promise.withResolvers();
  intercept(isSet, async route => {
    pending.resolve();
    await dispatch.promise;
    await route.continue();
  });
  const oldRead = Promise.withResolvers(), deliver = Promise.withResolvers();
  try {
    await equip().click();
    await bounded(pending.promise);
    assert.equal(row().is_equipped,false);
    assert.equal(await equip().isDisabled(),true);
    await equip().evaluate(control=>{control.click();control.click();});
    assert.equal(requests.length,before+1);
    await navigate(second);
    await navigate(first);
    await equip().waitFor();
    await message("Equipment changes blocked until reconciliation.").waitFor();
    intercept(isShelf, async route => {
      const response = await route.fetch({ maxRetries: 0, maxRedirects: 0 });
      oldRead.resolve(await response.json());
      await deliver.promise;
      await route.fulfill({ response });
    });
    await refreshButton().click();
    const snapshot = await bounded(oldRead.promise);
    assert.equal(snapshot.find(item=>item.id===armor)?.is_equipped,false);
    const posted = player.waitForResponse(response => response.url().endsWith("/" + rpc));
    dispatch.resolve();
    assert.equal((await (await posted).json()).is_equipped,true);
    await settle();
    deliver.resolve();
    await bounded(player.waitForFunction(() => !document.querySelector('[aria-label="Forge equipment status"] button')?.disabled));
    await message("Equipment changes blocked until reconciliation.").waitFor();
    assert.equal(row().is_equipped,true);
    await refresh(player);
    await unequip().waitFor();
    assert.equal(requests.length,before+1);
  } finally {
    dispatch.resolve();
    deliver.resolve();
  }
  assert.equal(ok(await command(owner,null)).is_equipped,false);
  await refresh(player);
  console.log("PASS C33-FORGE-EQUIP-BROWSER-PRECOMMIT repeated click single POST, signed precommit read cannot release later confirmation");

  await equip().waitFor();
  const restoreReads=intercept(isShelf, route => route.abort(), {once:false});
  try {
    await equip().click();
    await message("Equipment change completed; refresh equipment to reconcile readback.").waitFor();
  } finally {
    restoreReads();
  }
  assert.equal(row().is_equipped,true);
  intercept(isShelf, async route => {
    const response = await route.fetch({ headers: { ...route.request().headers(), range: "0-0", "range-unit":"items" },
      maxRetries: 0, maxRedirects: 0 });
    assert.match(response.headers()["content-range"],/^0-0\/2$/);
    await route.fulfill({ response });
  });
  await refreshButton().click();
  await message("Equipment readback or authorization unavailable.").waitFor();
  await message("Equipment changes blocked until reconciliation.").waitFor();
  await refresh(player);
  await unequip().waitFor();
  assert.equal(ok(await command(owner,null)).is_equipped,false);
  await refresh(player);
  console.log("PASS C33-FORGE-EQUIP-BROWSER-READBACK confirmed write remains held through failed and genuinely truncated reads");

  // Re-read the raw revision after the mounted starter-item round trip.
  const freshDagger = () => owner.api.from("inventory_items").select("*").eq("id",dagger.id).single().then(ok);
  assert.equal(ok(await command(owner,"body",await freshDagger())).equip_slot,"body");
  await refresh(player);
  const blockedCount=requests.length;
  await equip().click();
  await status(player).getByText(/Equipment change rejected \(23505\)/).waitFor();
  assert.equal(row().is_equipped,false);
  assert.equal(await equip().isDisabled(),true);
  assert.equal(requests.length,blockedCount+1);
  assert.equal(ok(await command(owner,null,await freshDagger())).is_equipped,false);
  await refresh(player);

  const staleReached=Promise.withResolvers(), staleRelease=Promise.withResolvers();
  intercept(isSet,async route=>{
    staleReached.resolve();
    await staleRelease.promise;
    await route.continue();
  });
  try{
    await equip().click();
    await bounded(staleReached.promise);
    assert.equal(ok(await command(owner,"body")).is_equipped,true);
  }finally{staleRelease.resolve();}
  await status(player).getByText(/Equipment change rejected \(40001\)/).waitFor();
  assert.equal(row().is_equipped,true);
  assert.equal(requests.length,blockedCount+2);
  await refresh(player);
  assert.equal(ok(await command(owner,null)).is_equipped,false);
  await refresh(player);
  console.log("PASS C33-FORGE-EQUIP-BROWSER-CONFLICT occupied and stale signed writes reject once; explicit signed refresh reconciles");

  const authTab=await player.context().newPage();
  const docId=await player.evaluate(()=>window.c33ForgeDocument=crypto.randomUUID());
  try{
    for(const transition of ["reauth","actor","logout"]){
      const capture=hold(), count=requests.length, previous=await refreshButton().elementHandle();
      try{
        await equip().click();
        assert.equal((await bounded(capture.ready)).id,armor);
        if(transition==="logout"){
          await authTab.getByRole("button",{name:"End fixture session"}).click();
          await authTab.getByText("Signed out",{exact:true}).waitFor();
          await player.waitForURL("**/login");
        }else{
          await signIn(authTab,transition==="reauth"?owner:delegate);
          if(transition==="actor") await player.getByText("No items yet.",{exact:true}).waitFor();
          else {
            await player.waitForFunction(element=>!element.isConnected,previous);
            await message("Equipment changes blocked until reconciliation.").waitFor();
          }
        }
      }finally{capture.release();}
      await bounded(capture.done);
      await settle();
      if(transition!=="reauth") await signIn(authTab,owner);
      await navigate(first);
      assert.equal(await player.evaluate(()=>window.c33ForgeDocument),docId);
      assert.equal(await status(player).getByText("Equipment change completed.",{exact:true}).count(),0);
      await message("Equipment changes blocked until reconciliation.").waitFor();
      await refresh(player);
      await previous.dispose();
      assert.equal(requests.length,count+1);
      assert.equal(row().is_equipped,true);
      assert.equal(ok(await command(owner,null)).is_equipped,false);
      await refresh(player);
    }
  }finally{await authTab.close();}
  console.log("PASS C33-FORGE-EQUIP-BROWSER-AUTH real committed responses across same-account reauth, actor switch and logout require new signed reconciliation");

  const signature = "(uuid,uuid,boolean,text,boolean,text,timestamptz)";
  const absent = "c33_temporarily_missing_forge_equip";
  const probe = {...row(),id:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"};
  const originalCode=(await command(owner,"body",probe)).error?.code;
  assert.equal(originalCode,"42501");
  async function waitSchema(code){
    for(let attempt=0;attempt<20;attempt++){
      if((await command(owner,"body",probe)).error?.code===code)return;
      await new Promise(resolve=>setTimeout(resolve,200));
    }
    assert.fail("Expected signed schema result "+code);
  }
  sql("ALTER FUNCTION public."+rpc+signature+" RENAME TO "+absent+";NOTIFY pgrst,'reload schema';");
  try{
    await waitSchema("PGRST202");
    const count=requests.length, initial=row();
    await equip().click();
    await status(player).getByText(/Equipment change rejected \(PGRST202\)/).waitFor();
    assert.equal(requests.length,count+1);
    assert.deepEqual(row(),initial);
    assert.equal(await equip().isDisabled(),true);
  }finally{
    sql("ALTER FUNCTION public."+absent+signature+" RENAME TO "+rpc+";NOTIFY pgrst,'reload schema';");
  }
  await waitSchema(originalCode);
  await refresh(player);
  console.log("PASS C33-FORGE-EQUIP-BROWSER-MISSING missing real signed RPC rejects once and stays blocked until explicit refresh");
}
