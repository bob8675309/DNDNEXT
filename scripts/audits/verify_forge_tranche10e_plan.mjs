// Research-only source and phase-order gate. Does not execute SQL or certify signed behavior.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function verifyPlan(m,resolveBlob){
  const must=(ok,msg)=>{if(!ok)throw Error(msg)};
  const order=["stage4","p2-p3","p4-before-cutover","p6-cutover","p7-equipment"];
  const required=[["base_stage4Composition","base_stage4Runner","base_stage4Manifest","base_stage4Gate"],["p2","p3","p2Runner","legacySend"],["p4","p4Runner","ownerDecision"],["p6","p6Runner"],["p7","p7Runner","legacySlots"]];
  const ids=["p2","p3","p4","p6","p7","p16","p19","p2Runner","p4Runner","p6Runner","p7Runner","p16Runner","p19Runner","ownerDecision","legacySend","legacySlots","base_stage4Composition","base_stage4Runner","base_stage4Manifest","base_stage4Gate","base_legacySend","base_legacySlots"];
  must(m.schema===1&&m.signedAcceptance===false,"Source gate cannot claim signed acceptance");
  must(m.scope==="public-source-only; signed execution pending","Unexpected scope");
  must(m.candidateBase==="6784dd80ac4d1003af73aff00352f1f2af8cfdbb"&&m.heldC34==="ce2e0cee3b33fa2c665db96b24189debe0d1947b","Changed source commit");
  must(Object.keys(m.sources).length===ids.length&&ids.every(id=>m.sources[id]),"Missing or extra source");
  for(const id of ids){
    const s=m.sources[id];must(s.commit===(id.startsWith("base_")?m.candidateBase:m.heldC34),"Wrong source commit "+id);
    must(/^(sql|scripts|docs)\/[\w./-]+$/.test(s.path)&&!s.path.split("/").includes(".."),"Unsafe source path "+id);
    must(/^[a-f0-9]{40}$/.test(s.blob)&&resolveBlob(s.commit,s.path)===s.blob,"Source identity mismatch "+id);
  }
  for(const id of ["legacySend","legacySlots"])must(m.sources[id].blob===m.sources["base_"+id].blob,"Original shared source differs "+id);
  must(m.phases.length===order.length,"Incomplete phase count");
  for(let i=0;i<order.length;i++){
    const p=m.phases[i];must(p.id===order[i],"Wrong phase order "+order[i]);
    must(JSON.stringify(p.after)===JSON.stringify(i?[order[i-1]]:[]),"Missing phase prerequisite "+p.id);
    must(JSON.stringify(p.sources)===JSON.stringify(required[i]),"Incomplete phase sources "+p.id);
  }
  must(["p16-p19-full-consent-and-assignment","original-trade-signed-acceptance","merchant-wallet-commerce","full-trigger-parity","production-release"].every(x=>m.deferred.includes(x)),"Required hold removed");
  return {sources:ids.length,phases:order.length,signedAcceptance:false};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const manifest=JSON.parse(readFileSync(new URL("../../docs/research/I2J_FORGE_TRANCHE10E_SOURCE_2026-12-02.json", import.meta.url), "utf8"));
  const lookup=(commit,path)=>execFileSync("git",["rev-parse","--verify",commit+":"+path],{encoding:"utf8"}).trim();
  console.log(JSON.stringify(verifyPlan(manifest,lookup)));
}
