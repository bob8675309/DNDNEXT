import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { once } from "node:events";
import { setTimeout as pause } from "node:timers/promises";
import { pairedPage, rpcs, temporaryPage } from "./paired_sources.mjs";

async function localPort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const {port} = server.address();
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

export async function runPairedBrowser({users,password,character,noticeName,personName,demote,removeNoticeReader,checkReceipts}) {
  const env = process.env;
  assert.ok(env.RUNNER_TEMP && env.PR318_BROWSER_CHROME && env.PR318_BROWSER_TOOL_ROOT);
  const {chromium} = createRequire(join(env.PR318_BROWSER_TOOL_ROOT,"browser.cjs"))("playwright-core");
  const scratch = mkdtempSync(join(env.RUNNER_TEMP,"pr318-paired-next-"));
  let next, browser;
  let logs = "";
  try {
    for (const dir of ["pages/admin","utils","components"]) mkdirSync(join(scratch,dir),{recursive:true});
    for (const file of ["utils/supabaseClient.js","components/SiteVisitTracker.js","package.json"]) {
      copyFileSync(file,join(scratch,file));
    }
    symlinkSync(resolve("node_modules"),join(scratch,"node_modules"),"dir");
    writeFileSync(join(scratch,temporaryPage),pairedPage(),{flag:"wx"});
    writeFileSync(join(scratch,"pages/_app.jsx"),
      'import SiteVisitTracker from "../components/SiteVisitTracker";\nexport default function App({Component,pageProps}) { return <><SiteVisitTracker/><Component {...pageProps}/></>; }\n');
    const port = await localPort();
    const origin = `http://127.0.0.1:${port}`;
    const route = origin + "/admin/__pr318_paired_research";
    const apiOrigin = env.DNDNEXT_ADMIN_NOTICE_LOCAL_URL;
    next = spawn(process.execPath, [resolve("node_modules/next/dist/bin/next"),"dev","--webpack","-H","127.0.0.1","-p",String(port)], {
      cwd:scratch, detached:true, stdio:["ignore","pipe","pipe"],
      env:{...env,NEXT_TELEMETRY_DISABLED:"1",NODE_ENV:"development",
        NEXT_PUBLIC_SUPABASE_URL:apiOrigin,NEXT_PUBLIC_SUPABASE_ANON_KEY:env.DNDNEXT_ADMIN_NOTICE_LOCAL_ANON_KEY},
    });
    for (const stream of [next.stdout,next.stderr]) stream.on("data", chunk => { logs = (logs+chunk).slice(-10000); });
    let ready = false;
    for (let attempt=0; attempt<55; attempt++) {
      if (next.exitCode !== null) break;
      const result = await fetch(route,{signal:AbortSignal.timeout(2500)}).catch(() => null);
      if (result?.ok && (await result.text()).includes("Recent site activity")) { ready=true; break; }
      await pause(1000);
    }
    assert.ok(ready,`Isolated source-derived Next page failed compilation: ${logs}`);
    browser = await chromium.launch({executablePath:env.PR318_BROWSER_CHROME,headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
    const context = await browser.newContext();
    const offsite = [];
    const errors = [];
    await context.route("**/*", async request => {
      const host = new URL(request.request().url()).origin;
      if ([origin,apiOrigin].includes(host)) return request.continue();
      offsite.push(host);
      return request.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.on("pageerror",error => errors.push(error.message));
    await page.goto(route,{waitUntil:"domcontentloaded"});
    await page.waitForFunction(() => Boolean(window.__PR318_TEST__));
    const enter = async who => {
      const {uid,email} = users[who];
      assert.equal(await page.evaluate(([e,p]) => window.__PR318_TEST__.login(e,p),[email,password]),uid);
    };
    const body = () => page.locator("body").innerText();
    const noticeRow = page.getByRole("row").filter({hasText:noticeName});
    const hasBoth = async () => {
      await page.getByText(personName,{exact:true}).waitFor();
      await noticeRow.waitFor();
      await page.getByText("/paired-landing",{exact:true}).waitFor();
      assert.doesNotMatch(await body(),/PAIRED_(PRIVATE_STORY|GM_SECRET|RAW_DETAILS)/);
      assert.equal(await noticeRow.getByRole("link",{name:"Open in NPC manager"}).getAttribute("href"),`/npcs?focus=npc:${character}`);
    };
    const denied = async () => {
      await page.getByText("Admin access is required to view site activity.",{exact:true}).waitFor();
      assert.equal(await page.getByText(personName,{exact:true}).count(),0);
      assert.equal(await noticeRow.count(),0);
    };
    const refresh = () => page.getByRole("button",{name:"Refresh",exact:true}).click();
    const review = () => noticeRow.getByRole("button",{name:"Mark reviewed"}).click();
    const reviewed = () => noticeRow.getByText("Reviewed",{exact:true}).waitFor();
    await denied();
    for (const who of ["admin","gm","dm"]) { await enter(who); await hasBoth(); }
    for (const who of ["player","unknown","upper","creator","editor","inventory"]) { await enter(who); await denied(); }
    console.log("PASS PR318-PAIR-MOUNT: genuine Next and Chromium combined report/inbox, exact role matrix, safe projection and original NPC href.");

    // Fetch each old actor response before releasing it. This tests stale
    // successful responses, rather than delayed requests sent after a switch.
    const hold = async (endpoint, action, during) => {
      const urls = endpoint.map(name => "**/rest/v1/rpc/" + name);
      const captured = endpoint.map(() => Promise.withResolvers());
      const completed = endpoint.map(() => Promise.withResolvers());
      const release = Promise.withResolvers();
      const handlers = endpoint.map((_,index) => async request => {
        try {
          const response = await request.fetch();
          assert.ok(response.ok(),"Held RPC must return a genuine authorized response");
          captured[index].resolve();
          await release.promise;
          await request.fulfill({response});
          completed[index].resolve();
        } catch (error) {
          captured[index].reject(error);
          completed[index].reject(error);
        }
      });
      for (let index=0; index<urls.length; index++) await page.route(urls[index],handlers[index],{times:1});
      try {
        await action();
        await Promise.race([Promise.all(captured.map(entry => entry.promise)),pause(18000).then(() => assert.fail("Did not hold all requested RPC responses"))]);
        await during();
      } finally { release.resolve(); }
      await Promise.all(completed.map(entry => entry.promise));
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    };
    for (const [label,endpoints] of [["ACTIVITY",[rpcs.activity]],["NOTICE",[rpcs.notices]],["BOTH",[rpcs.activity,rpcs.notices]]]) {
      await enter("admin"); await hasBoth();
      await hold(endpoints,refresh,async () => { await enter("player"); await denied(); });
      await denied();
      console.log(`PASS PR318-PAIR-STALE-${label}: delayed successful old response discarded after actor switch.`);
    }

    await enter("admin"); await hasBoth();
    await hold([rpcs.review],review,async () => {
      await enter("gm"); await hasBoth();
      await noticeRow.getByRole("button",{name:"Mark reviewed"}).waitFor();
    });
    await noticeRow.getByRole("button",{name:"Mark reviewed"}).waitFor();
    await review(); await reviewed();
    await enter("admin"); await hasBoth(); await reviewed();
    checkReceipts();
    console.log("PASS PR318-PAIR-REVIEW: stale write response discarded and independent signed Admin/GM receipts preserved.");

    await page.evaluate(() => window.__PR318_TEST__.logout());
    await denied();
    await enter("dm"); await hasBoth();
    demote(); await refresh(); await denied();
    console.log("PASS PR318-PAIR-REVOKE: logout clears both panels and same-JWT role demotion denies Refresh.");

    await enter("admin"); await hasBoth();
    await removeNoticeReader();
    await refresh();
    await page.getByText("Character creation notices require the matching database migration.",{exact:true}).waitFor();
    await page.getByText(personName,{exact:true}).waitFor();
    assert.equal(await noticeRow.count(),0);
    assert.deepEqual(offsite,[]);
    assert.deepEqual(errors,[]);
    console.log("PASS PR318-PAIR-MISSING: actual missing notice RPC, honest inbox error, preserved activity and zero external browser requests.");
  } finally {
    try { if (browser) await browser.close(); }
    finally {
      if (next?.pid && next.exitCode === null) {
        process.kill(-next.pid,"SIGTERM");
        await once(next,"exit");
      }
      rmSync(scratch,{recursive:true,force:true});
    }
  }
}
