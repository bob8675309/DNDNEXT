import {sourceRecord,workspaceFile,inspectWorkspace,restoreWorkspace} from './workspaceFile.mjs';
import {stageAccounts,simulateStage} from './simulateStages.mjs';
import {simulateCosts} from './simulateCosts.mjs';
import {sharedCosts} from './sharedCosts.mjs';
import {termFields,termReview} from './resourceTermsDraft.mjs';
import {assignmentOptions,assignmentReview} from './effectAssignments.mjs';
import {resourceTerms,reviewResources} from './resourceReview.mjs';
import {inspectDiceChains,sameDiceValue} from './auditDiceChains.mjs';
import { previewMaterials } from './previewMaterials.mjs';
import { previewStages } from './previewStages.mjs';
import { previewHealing } from './previewHealing.mjs';
import { previewTrack } from './previewTrack.mjs';
import { previewRecovery } from './previewRecovery.mjs';
import { previewTiming } from './previewTiming.mjs';
// node scripts/creator/buildWorkshop.mjs PRIVATE_INPUT.json PRIVATE_OUTPUT.html
import { readFileSync, writeFileSync } from 'node:fs';
import { analyze, fork, chainIndexes, pathIndexes, dependencyWarnings } from './spellDrafts.mjs';
import { plans } from './spellPlans.mjs';

const read = path => readFileSync(path,'utf8');
const ledger = JSON.parse(read(new URL('../data/spell_mechanics_coverage.json',import.meta.url)));
const rows = analyze(JSON.parse(read(process.argv[2])),ledger.spells);
if (!rows.length) throw Error('Empty catalog');
const template = read(new URL('./workshop.html',import.meta.url));
const js = 'const rows='+JSON.stringify(rows).replaceAll('<','\\u003c')+';\n'+[sourceRecord,workspaceFile,inspectWorkspace,restoreWorkspace,stageAccounts,simulateStage,simulateCosts,sharedCosts,termFields,termReview,assignmentOptions,assignmentReview,resourceTerms,reviewResources,inspectDiceChains,sameDiceValue,previewMaterials,previewStages,previewHealing,previewTrack,previewRecovery,previewTiming,fork,chainIndexes,pathIndexes,dependencyWarnings].map(fn=>fn.toString()).join('\n');
writeFileSync(process.argv[3],template.replace('/*DATA*/',()=>js),{flag:'wx',mode:0o600});
const clauses = rows.flatMap(r=>r.clauses);
console.log({
  records:rows.length, prior:rows.filter(r=>r.prior.length).length,
  sources:new Set(rows.map(r=>r.source)).size,
  plans:rows.filter(r=>r.steps.length).length, absentPlans:Object.keys(plans).filter(k=>!rows.some(r=>r.key===k)),
  blocks:rows.reduce((sum,r)=>sum+r.steps.length,0),unreviewed:rows.filter(r=>!r.steps.length).length,
  topics:new Set(clauses.flatMap(c=>c.topics)).size,
  clauses:clauses.length, withoutTopic:clauses.filter(c=>!c.topics.length).length,
  entirelyUnclassified:rows.filter(r=>!r.clauses.some(c=>c.topics.length)).length,
  alternate:rows.filter(r=>r.edition==='alternate printing').length
});
