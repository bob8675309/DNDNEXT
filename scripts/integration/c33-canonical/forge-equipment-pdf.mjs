import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { PDFDocument } from "pdf-lib";

const templateRoute = "**/forms/5E_CharacterSheet_Fillable.pdf";

export async function installPdfCapture(page) {
  await page.evaluate(() => {
    window.c33EquipmentPdf = [];
    window.c33EquipmentPdfDestinations = [];
    const create = URL.createObjectURL.bind(URL);
    URL.createObjectURL = value => {
      if (value instanceof Blob && value.type === "application/pdf") {
        const index = window.c33EquipmentPdf.push(null) - 1;
        void value.arrayBuffer().then(bytes => { window.c33EquipmentPdf[index] = [...new Uint8Array(bytes)]; });
        // Capture the genuine, fully authorized PDF bytes at the final browser
        // handoff. Substitute only the navigation destination in this harness:
        // Chromium's built-in PDF extension has its own chrome: resources,
        // which are deliberately not exempted by the network isolation guard.
        // The separate retained official PDF suite still tests native previews.
        const destination = create(new Blob([
          "<!doctype html><html><body><p id='c33-pdf-handoff'>Captured official PDF handoff</p></body></html>"
        ], { type: "text/html" }));
        window.c33EquipmentPdfDestinations[index] = destination;
        return destination;
      }
      return create(value);
    };
  });
}

export async function verifyEquipmentPdf(page, name, ac) {
  const before = await page.evaluate(() => window.c33EquipmentPdf.length);
  const opening = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Print Sheet", exact: true }).click();
  const popup = await opening;
  try {
    await page.waitForFunction(index => Array.isArray(window.c33EquipmentPdf[index]), before);
    const bytes = Buffer.from(await page.evaluate(index => window.c33EquipmentPdf[index], before));
    const destination = await page.evaluate(index => window.c33EquipmentPdfDestinations[index], before);
    assert.ok(destination.startsWith("blob:" + new URL(page.url()).origin + "/"), "Expected a local captured PDF handoff URL");
    await popup.waitForURL(destination, { waitUntil: "domcontentloaded" });
    assert.equal(await popup.locator("#c33-pdf-handoff").innerText(), "Captured official PDF handoff");
    assert.equal(popup.url(), destination, "Print must navigate the actual preview popup to its captured handoff");
    assert.equal(await page.evaluate(() => window.c33EquipmentPdfDestinations.length), before + 1);
    assert.equal(await page.evaluate(() => window.c33EquipmentPdf.length), before + 1);
    const pdf = await PDFDocument.load(bytes);
    assert.equal(pdf.getPageCount(), 3);
    assert.equal(pdf.getTitle(), name + " - DNDNext Character Sheet");
    // 72 dpi makes the official template's page coordinates equal pixels.
    // Its AC widget is x=234.043 y=625.561 w=27.36 h=25.92 on a 792-point page.
    const text = execFileSync("pdftotext", [
      "-r", "72", "-f", "1", "-l", "1", "-x", "235", "-y", "141", "-W", "26", "-H", "25", "-", "-",
    ], { input: bytes, encoding: "utf8" });
    assert.equal(text.trim(), String(ac), "Official AC field should match mounted Sheet");
  } finally {
    await popup.close();
  }
}

export async function verifyPdfEviction(page, transition, bounded) {
  const before = await page.evaluate(() => window.c33EquipmentPdf.length);
  const received = Promise.withResolvers(), release = Promise.withResolvers();
  await page.route(templateRoute, async route => {
    try {
      const response = await route.fetch({ maxRetries: 0, maxRedirects: 0 });
      assert.ok(response.ok(), "Expected genuine official template");
      received.resolve();
      await release.promise;
      await route.fulfill({ response });
    } catch (error) {
      received.reject(error);
      throw error;
    }
  }, { times: 1 });
  const opening = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Print Sheet", exact: true }).click();
  const popup = await opening;
  const closed = popup.waitForEvent("close");
  try {
    await bounded(received.promise);
    await transition();
  } finally {
    release.resolve();
  }
  await bounded(closed);
  assert.equal(await page.evaluate(() => window.c33EquipmentPdf.length), before, "A stale attempt allocated a PDF blob URL");
  assert.equal(await page.evaluate(() => window.c33EquipmentPdfDestinations.length), before, "A stale attempt allocated a preview destination");
}
