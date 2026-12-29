import assert from "node:assert/strict";
import test from "node:test";
import { classifyForgeBrowserRequest } from "./forge-browser-request-policy.mjs";
const local = ["http://127.0.0.1:54321", "http://127.0.0.1:3178"];
const policy = (url, type = "document") => classifyForgeBrowserRequest(url, type, local);

test("exact local origins and same-origin local PDF blobs remain allowed", () => {
 for (const url of [local[0]+"/rest/v1/inventory_items",local[1]+"/inventory","blob:"+local[1]+"/00000000-0000-4000-8000-000000000001"])
   assert.deepEqual(policy(url),{action:"continue"});
});
test("inline data and about blank are separately classified but still aborted", () => {
 assert.deepEqual(policy("data:application/pdf;base64,AAAA"),{action:"abort-inline",protocol:"data:",resourceType:"document"});
 assert.deepEqual(policy("about:blank"),{action:"abort-inline",protocol:"about:",resourceType:"document"});
});
test("opaque origin is not a general exception", () => {
 for (const url of ["file:///tmp/secret","blob:null/secret","chrome-extension://unknown/secret","about:config","javascript:void(0)"]) {
   const result=policy(url);
   assert.equal(result.action,"abort-unexpected");
   assert.equal(JSON.stringify(result).includes("secret"),false);
 }
});
test("remote requests stay blocked and only existing bootstrap path is exempt from unexpected count", () => {
 assert.equal(policy("https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css","stylesheet").action,"abort-bootstrap");
 for(const url of ["https://cdn.jsdelivr.net/npm/other/dist/a.js","https://example.invalid/private?q=hidden","http://127.0.0.1:9999/","https://127.0.0.1:3178/","blob:https://example.invalid/id"]){
  const result=policy(url);assert.equal(result.action,"abort-unexpected");assert.equal(JSON.stringify(result).includes("hidden"),false);
 }
});
