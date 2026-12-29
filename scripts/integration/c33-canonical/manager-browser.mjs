import assert from "node:assert/strict";

export async function verifyManagerAndShop({ page, open, surface, appOrigin, interceptLocalResponse,
  sql, idLiteral, cid, created, second, creator, gm, inventory, firstName }) {
  const otherId = idLiteral(second.data);
  const beforeOther = () => sql(`SELECT jsonb_build_array(to_jsonb(c),to_jsonb(s)) FROM public.characters c
    JOIN public.character_sheets s ON s.character_id=c.id WHERE c.id=${otherId}`);
  const otherBaseline = beforeOther();
  const story = () => sql(`SELECT secret_text FROM public.character_backstory_secrets WHERE character_id=${cid}`);
  const storyBaseline = story();
  const managerSheet = page.locator(".npcs-page-root .csheet").filter({ has: page.getByRole("button", { name: "Edit", exact: true }) });
  const edit = page.locator(".npcs-page-root .csheet .csheet-actions");
  const done = edit.getByRole("button", { name: "Done", exact: true });
  const field = name => page.locator(".npc-panel-scroll .small")
    .filter({ hasText: new RegExp("^" + name + "$") }).locator("xpath=..").locator("input,textarea").filter({ visible: true });

  await open(gm);
  await surface.getByRole("heading", { name: firstName }).waitFor();
  await page.getByText("GM access management", { exact: true }).waitFor();
  await managerSheet.getByRole("button", { name: "Edit", exact: true }).click();
  await field("Motivation / Want").fill("Synthetic durable motivation");
  await field("Traits").fill("Synthetic durable Sheet traits");
  await field("Secret \\(optional\\)").fill("Synthetic revised GM secret");
  const narrative = page.waitForResponse(r => r.url().endsWith("/rpc/c34_npc_narrative_save_research_v1"));
  const sheet = page.waitForResponse(r => r.url().includes("/character_sheets?") && r.request().method() === "POST");
  await done.click();
  const narrativeReply = await narrative;
  assert.ok(narrativeReply.ok(), "Signed narrative status " + narrativeReply.status());
  const sheetReply = await sheet;
  assert.ok(sheetReply.ok(), "Signed Sheet status " + sheetReply.status() +
    (sheetReply.ok() ? "" : " " + JSON.stringify(await sheetReply.json())));
  await surface.getByRole("region", { name: "GM dossier" }).getByText("Synthetic revised GM secret").waitFor();
  assert.equal(sql(`SELECT sheet#>>'{personality,traits}' FROM public.character_sheets WHERE character_id=${cid}`), "Synthetic durable Sheet traits");
  assert.equal(sql(`SELECT motivation FROM public.characters WHERE id=${cid}`), "Synthetic durable motivation");
  assert.equal(story(), storyBaseline);
  assert.equal(beforeOther(), otherBaseline);
  console.log("::notice title=C3.3 manager::PASS C33-WRITE-01 full manager Edit/Done writes the original narrative, Sheet and GM secret contracts and rehydrates Profile.");

  await open(creator);
  await managerSheet.getByRole("button", { name: "Edit", exact: true }).click();
  assert.equal(await field("Secret \\(optional\\)").count(), 0);
  await field("Motivation / Want").fill("Never written after revocation");
  sql(`UPDATE public.character_permissions SET can_edit=false WHERE character_id=${cid} AND user_id=${idLiteral(creator.id)}`);
  await done.click();
  await page.getByText("Character edit authorization expired.", { exact: false }).waitFor();
  assert.equal(sql(`SELECT motivation FROM public.characters WHERE id=${cid}`), "Synthetic durable motivation");
  assert.equal(story(), storyBaseline);
  assert.equal(beforeOther(), otherBaseline);
  sql(`UPDATE public.character_permissions SET can_edit=true WHERE character_id=${cid} AND user_id=${idLiteral(creator.id)}`);
  console.log("::notice title=C3.3 manager::PASS C33-WRITE-02 stale editor submission is rejected with persisted narrative, Story and other character unchanged.");

  await open(gm);
  await managerSheet.getByRole("button", { name: "Edit", exact: true }).click();
  await field("Secret \\(optional\\)").fill("Never written after demotion");
  sql(`UPDATE public.user_profiles SET role='player' WHERE id=${idLiteral(gm.id)}`);
  await done.click();
  await page.getByText("Character edit authorization expired.", { exact: false }).waitFor();
  assert.equal(sql(`SELECT secret FROM public.characters WHERE id=${cid}`), "Synthetic revised GM secret");
  sql(`UPDATE public.user_profiles SET role='gm' WHERE id=${idLiteral(gm.id)}`);
  console.log("::notice title=C3.3 manager::PASS C33-WRITE-03 same-session GM demotion blocks a pending draft.");

  await open(gm);
  await surface.getByRole("button", { name: "Sheet & Rolls", exact: true }).click();
  interceptLocalResponse((_request, pathname) => pathname === "/forms/5E_CharacterSheet_Fillable.pdf", async route => {
    const response = await route.fetch();
    sql(`UPDATE public.characters SET secret='Changed while the PDF is preparing' WHERE id=${cid}`);
    await route.fulfill({ response });
  });
  await surface.getByRole("button", { name: "Print Sheet", exact: true }).click();
  await surface.getByText("Character Sheet print data changed. Refresh before printing.", { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => window.__c33ProfilePdf), undefined);
  sql(`UPDATE public.characters SET secret='Synthetic revised GM secret' WHERE id=${cid}`);
  console.log("::notice title=C3.3 manager::PASS C33-PRINT-01 changed private narrative during PDF preparation produces no stale download.");

  await open(creator);
  await managerSheet.getByRole("button", { name: "Edit", exact: true }).click();
  await field("Motivation / Want").fill("Synthetic bound in-flight edit");
  const writerUrl = "**/rest/v1/rpc/c34_npc_narrative_save_research_v1";
  const writeCaptured = Promise.withResolvers();
  const resumeWrite = Promise.withResolvers();
  const writeDelivered = Promise.withResolvers();
  let writeClaimed = false;
  const cancelWriteHold = interceptLocalResponse((_request, pathname) =>
    pathname === "/rest/v1/rpc/c34_npc_narrative_save_research_v1", async route => {
      writeClaimed = true;
      try {
        const response = await route.fetch({ timeout: 10000 });
        assert.ok(response.ok());
        writeCaptured.resolve();
        await resumeWrite.promise;
        await route.fulfill({ response });
        writeDelivered.resolve();
      } catch (error) {
        writeCaptured.resolve(error);
        writeDelivered.resolve(error);
      }
    });
  try {
    const issued = page.waitForRequest(writerUrl);
    await done.click();
    await issued;
    const error = await writeCaptured.promise;
    if (error) throw error;
    await page.getByLabel("Selected NPC").selectOption(second.data);
    await surface.getByRole("heading", { name: "Synthetic alternate Profile" }).waitFor();
  } finally {
    resumeWrite.resolve();
    cancelWriteHold();
    if (writeClaimed) {
      const error = await writeDelivered.promise;
      if (error) throw error;
    }
  }
  assert.equal(beforeOther(), otherBaseline);
  assert.equal(sql(`SELECT motivation FROM public.characters WHERE id=${cid}`), "Synthetic bound in-flight edit");

  // Hold one genuine response for the previous selection while the next
  // character resolves through the normal signed application path.
  const captured = Promise.withResolvers();
  const resume = Promise.withResolvers();
  const delivered = Promise.withResolvers();
  let claimed = false;
  const cancelProfileHold = interceptLocalResponse((request, pathname) =>
    pathname === "/rest/v1/rpc/get_npc_profile_visible_v1" && request.postDataJSON()?.p_character_id === created.data, async route => {
      claimed = true;
      try {
        const response = await route.fetch({ timeout: 10000 });
        assert.ok(response.ok());
        captured.resolve();
        await resume.promise;
        await route.fulfill({ response });
        delivered.resolve();
      } catch (error) {
        captured.resolve(error);
        delivered.resolve(error);
      }
    });
  let timer;
  try {
    await page.getByLabel("Selected NPC").selectOption(created.data);
    const error = await Promise.race([
      captured.promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Signed Profile response was not captured.")), 15000);
      }),
    ]);
    if (error) throw error;
    await page.getByLabel("Selected NPC").selectOption(second.data);
    await surface.getByRole("heading", { name: "Synthetic alternate Profile" }).waitFor();
  } finally {
    clearTimeout(timer);
    resume.resolve();
    cancelProfileHold();
    if (claimed) {
      const error = await delivered.promise;
      if (error) throw error;
    }
  }
  assert.equal(await surface.getByRole("heading", { name: firstName, exact: true }).count(), 0);
  console.log("::notice title=C3.3 manager::PASS C33-WRITE-04 delayed signed Profile and narrative replies stay bound to the original selection.");

  const merchant = sql(`INSERT INTO public.characters(id,name,kind,is_hidden,storefront_enabled)
    VALUES(gen_random_uuid(),'Synthetic Lantern Store','merchant',false,true) RETURNING id`);
  const mid = idLiteral(merchant);
  sql(`INSERT INTO public.character_stock(character_id,display_name,qty,price_gp,card_payload)
    VALUES(${mid},'Fixture Lantern',2,4,'{"name":"Fixture Lantern"}');
    INSERT INTO public.inventory_items(owner_id,item_name) VALUES(${mid},'Unrelated existing Lantern');
    INSERT INTO public.character_permissions(character_id,user_id,can_inventory)
    VALUES(${mid},${idLiteral(inventory.id)},true)`);
  const commerce = () => sql(`SELECT jsonb_build_array((SELECT jsonb_agg(to_jsonb(s) ORDER BY id) FROM public.character_stock s),
    (SELECT jsonb_agg(to_jsonb(i) ORDER BY id) FROM public.inventory_items i))`);
  const baseline = commerce();
  const merchantPage = appOrigin + "/npcs?focus=merchant:" + merchant;
  await open(inventory, merchantPage);
  const browse = surface.getByRole("button", { name: "Let me browse your wares.", exact: true });
  const back = surface.getByRole("button", { name: "Return to Profile", exact: true });
  await browse.waitFor();
  assert.equal(await back.count(), 0);
  assert.equal(await surface.getByRole("region", { name: "GM dossier" }).count(), 0);
  assert.equal(await surface.getByRole("region", { name: "Private character backstory" }).count(), 0);
  await surface.getByRole("button", { name: "Sheet & Rolls" }).click();
  await surface.getByText("No character sheet is available to this account.", { exact: true }).waitFor();
  await surface.getByRole("button", { name: "Profile", exact: true }).click();
  await browse.click();
  await back.waitFor();
  await surface.getByText("Fixture Lantern", { exact: true }).first().waitFor();
  await back.click();
  await browse.waitFor();
  assert.equal(await back.count(), 0);
  await browse.click();
  await back.waitFor();
  await page.getByLabel("Selected NPC").selectOption(second.data);
  await surface.getByRole("heading", { name: "Synthetic alternate Profile" }).waitFor();
  assert.equal(await back.count(), 0);
  assert.equal(commerce(), baseline);
  await page.getByLabel("Selected NPC").selectOption(merchant);
  await browse.click();
  await back.waitFor();
  const authTab = await page.context().newPage();
  try {
    await authTab.goto(appOrigin + "/__c33_canonical_story?id=" + created.data);
    await authTab.getByRole("button", { name: "End fixture session" }).click();
    await page.getByText("Sign in to view character profiles.", { exact: true }).waitFor();
    assert.equal(await back.count(), 0);
    assert.equal(page.url(), merchantPage);
    await authTab.getByLabel("Fixture email").fill(creator.email);
    await authTab.getByLabel("Fixture password").fill(creator.password);
    await authTab.getByRole("button", { name: "Start fixture session" }).click();
    await browse.waitFor();
    assert.equal(await back.count(), 0);
    assert.equal(page.url(), merchantPage);
  } finally {
    await authTab.close();
  }
  assert.equal(commerce(), baseline);
  console.log("::notice title=C3.3 manager::PASS C33-SHOP-01 explicit Profile-to-Shop round trip, selection eviction and inventory/stock preservation.");
  return merchant;
}
