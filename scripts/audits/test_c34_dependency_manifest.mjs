// Research-only synthetic manifest verifier. No live bypass or signed acceptance.
import assert from 'node:assert/strict';
import { readDependencyEvidence } from './c34_dependency_evidence.mjs';
import { createHash } from 'node:crypto';
const sha = s => createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
const oid = s => typeof s === 'string' && /^[0-9a-f]{40}$/.test(s);
const safe = p => typeof p === 'string' && /^[A-Za-z0-9_.@/-]+$/.test(p) && p.split('/').every(x=>x && x!=='.' && x!=='..');
const census = 'scripts/integration/c34/test_t46_p3_p4b_c2b13_merchant_writer_census.mjs';
const signedBlob = '7343fcffdca0ee76c0785b6e9e341b48a7951d2e';
// Inputs are synthetic attestations, not evidence of actual repository closure.
export function verifyManifest(m) {
  const fail = reason => ({candidate:false, reason, closureProven:false,bypassAuthorized:false,recommendation:'full'});
  if (!m || !oid(m.checkout) || m.completeCheckout!==true || m.completeDiff!==true || m.diffCheckout!==m.checkout || m.workflowBlob!==signedBlob || m.trusted!==true || m.statusPreserved!==true) return fail('unverified context');
  if (!Array.isArray(m.tree)||!Array.isArray(m.nodes)||!Array.isArray(m.roots)||!Array.isArray(m.diff)||!m.roots.length||!m.diff.length) return fail('missing inventory');
  const tree=new Map(), nodes=new Map();
  for(const t of m.tree) {
    if(!t||!safe(t.path)||!oid(t.blob)||t.mode!=='100644'||tree.has(t.path)) return fail('invalid tree');
    tree.set(t.path,t.blob);
  }
  for(const n of m.nodes) {
    if(!n||!safe(n.path)||nodes.has(n.path)||tree.get(n.path)!==n.blob||!oid(n.blob)||n.reviewed!==true||!Array.isArray(n.edges)||!Array.isArray(n.unresolved)||n.unresolved.length||n.dynamicUnknown!==false||n.generatedUnknown!==false) return fail('unresolved node');
    nodes.set(n.path,n);
  }
  const seen=new Set(), queue=[...m.roots];
  while(queue.length) {
    const p=queue.pop();
    if(seen.has(p)) continue;
    const n=nodes.get(p);
    if(!n) return fail('missing edge');
    seen.add(p);
    for(const e of n.edges) {
      if(!safe(e)||!nodes.has(e)) return fail('missing edge');
      queue.push(e);
    }
  }
  const changed=new Set();
  for(const d of m.diff) {
    if(!d||d.status!=='modified'||!safe(d.path)||changed.has(d.path)||d.path!==census||!tree.has(d.path)||seen.has(d.path)) return fail('sensitive or ambiguous diff');
    changed.add(d.path);
  }
  return {candidate:true,reason:'synthetic disjoint graph only',closureProven:false,bypassAuthorized:false,recommendation:'full'};
}
const root='scripts/signed.mjs', dep='data/generated.json';
const fixture={checkout:'a'.repeat(40),diffCheckout:'a'.repeat(40),completeCheckout:true,completeDiff:true,trusted:true,statusPreserved:true,workflowBlob:signedBlob,roots:[root],diff:[{path:census,status:'modified'}],tree:[root,dep,census].map(path=>({path,blob:sha(path),mode:'100644'})),nodes:[root,dep].map(path=>({path,blob:sha(path),reviewed:true,edges:path===root?[dep]:[],unresolved:[],dynamicUnknown:false,generatedUnknown:false}))};
assert.equal(verifyManifest(fixture).candidate,true);
const mutations=[
 m=>m.completeCheckout=false,m=>m.completeDiff=false,m=>m.diffCheckout='b'.repeat(40),m=>m.trusted=false,m=>m.statusPreserved=false,m=>m.workflowBlob='b'.repeat(40),
 m=>m.nodes.pop(),m=>m.nodes[0].edges.push('missing.js'),m=>m.nodes[0].unresolved.push('computed import'),m=>m.nodes[0].dynamicUnknown=true,m=>m.nodes[1].generatedUnknown=true,m=>m.nodes[0].blob='b'.repeat(40),m=>m.tree.push(m.tree[0]),m=>m.tree[0].mode='120000',m=>m.diff[0].status='renamed',m=>m.diff[0].status='removed',m=>m.diff.push({path:dep,status:'modified'}),m=>m.roots.push(census),m=>m.nodes[0].reviewed=false,m=>m.diff.push(m.diff[0])
];
for(const mutate of mutations){const m=structuredClone(fixture);mutate(m);assert.equal(verifyManifest(m).candidate,false);}
for(const m of [fixture,null,...mutations.map(fn=>{const m=structuredClone(fixture);fn(m);return m;})]) {const r=verifyManifest(m);assert.equal(r.bypassAuthorized,false);assert.equal(r.closureProven,false);assert.equal(r.recommendation,'full');}
console.log('Synthetic manifest cases passed:',1+mutations.length);
// Completion requires independently authenticated complete diff, complete candidate-scope
// dependency evidence (including generated/runtime inputs), unchanged workflow/trust,
// and authorized required-status semantics. Lexical scans and this prototype cannot prove these.

// Synthetic evidence envelope: bind the complete flat inventory to an independently
// supplied digest and required roots. This is NOT a Git tree hash or live attestation.
function inventoryDigest(tree) {
  return createHash('sha256').update(JSON.stringify(tree.map(t=>[t.path,t.mode,t.blob]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0))).digest('hex');
}
export function verifyManifestEnvelope(m, expected) {
  const fail=reason=>({candidate:false,reason,closureProven:false,bypassAuthorized:false,recommendation:'full'});
  if(!expected || !oid(expected.checkout) || !Array.isArray(expected.requiredRoots) || !expected.requiredRoots.length || !expected.requiredRoots.every(safe) || new Set(expected.requiredRoots).size!==expected.requiredRoots.length || !Number.isSafeInteger(expected.entryCount) || expected.entryCount<1 || typeof expected.inventoryDigest!=='string' || !/^[0-9a-f]{64}$/.test(expected.inventoryDigest)) return fail('invalid external expectation');
  const result=verifyManifest(m);
  if(!result.candidate) return result;
  if(m.checkout!==expected.checkout || m.tree.length!==expected.entryCount || inventoryDigest(m.tree)!==expected.inventoryDigest) return fail('inventory identity mismatch');
  if(new Set(m.roots).size!==m.roots.length || expected.requiredRoots.some(p=>!m.roots.includes(p))) return fail('required root omitted');
  const paths=new Set(m.tree.map(t=>t.path));
  for(const p of paths) {const parts=p.split('/'); for(let i=1;i<parts.length;i++) if(paths.has(parts.slice(0,i).join('/'))) return fail('file directory collision');}
  return result;
}
const envelope={checkout:fixture.checkout,requiredRoots:[root],entryCount:fixture.tree.length,inventoryDigest:inventoryDigest(fixture.tree)};
assert.equal(verifyManifestEnvelope(fixture,envelope).candidate,true);
const envelopeCases=[
 m=>m.tree.reverse(), // ordering is immaterial
 m=>m.tree.push({path:'extra.txt',mode:'100644',blob:sha('extra')}),
 m=>m.tree.find(t=>t.path===census).blob=sha('different'),
 m=>m.roots=[dep],
 m=>m.roots.push(root),
 m=>m.checkout=m.diffCheckout='b'.repeat(40),
 m=>m.tree.pop(),
 m=>m.tree[0]=null
];
for(const [i,mutate] of envelopeCases.entries()){const m=structuredClone(fixture);mutate(m);const r=verifyManifestEnvelope(m,envelope);assert.equal(r.candidate,i===0);assert.equal(r.bypassAuthorized,false);assert.equal(r.closureProven,false);assert.equal(r.recommendation,'full');}
for(const e of [null,{...envelope,requiredRoots:[]},{...envelope,entryCount:NaN},{...envelope,inventoryDigest:'bad'}]) assert.equal(verifyManifestEnvelope(fixture,e).candidate,false);
console.log('Synthetic envelope cases passed:',1+envelopeCases.length+4);

// Native SHA-1 Git tree reconstruction for the restricted synthetic regular-file
// inventory. Unsupported modes/names fail closed; no claim of real checkout custody.
function nativeTreeOid(entries) {
  if(!Array.isArray(entries)||!entries.length) return null;
  const top=new Map();
  for(const e of entries) {
    if(!e||typeof e.path!=='string'||/[\x00-\x1f\x7f]/.test(e.path)||!e.path.split('/').every(x=>x&&x!=='.'&&x!=='..')||!oid(e.blob)||!['100644','100755'].includes(e.mode)) return null;
    const parts=e.path.split('/');
    let dir=top;
    for(const name of parts.slice(0,-1)) {
      if(!dir.has(name)) dir.set(name,new Map());
      dir=dir.get(name);
      if(!(dir instanceof Map)) return null;
    }
    const name=parts.at(-1);
    if(dir.has(name)) return null;
    dir.set(name,{mode:e.mode,blob:e.blob});
  }
  function hash(dir) {
    const rows=[...dir].map(([name,value])=>({name,value,key:name+(value instanceof Map?'/':'')}));
    rows.sort((a,b)=>Buffer.compare(Buffer.from(a.key),Buffer.from(b.key)));
    const bytes=Buffer.concat(rows.map(({name,value})=>Buffer.concat([
      Buffer.from((value instanceof Map?'40000':value.mode)+' '+name+'\0'),
      Buffer.from(value instanceof Map?hash(value):value.blob,'hex')
    ])));
    return createHash('sha1').update('tree '+bytes.length+'\0').update(bytes).digest('hex');
  }
  return hash(top);
}
export function verifyNativeTreeEnvelope(m, expected) {
  const fail={candidate:false,reason:'native tree identity unavailable or mismatched',closureProven:false,bypassAuthorized:false,recommendation:'full'};
  if(!expected||!oid(expected.treeOid)||expected.truncated!==false||!m||nativeTreeOid(m.tree)!==expected.treeOid) return fail;
  return verifyManifestEnvelope(m,expected);
}
// Independently assembled one-file tree object, plus nested inventory cases.
const singleBytes=Buffer.concat([Buffer.from('100644 a\0'),Buffer.from(sha('a'),'hex')]);
const singleOid=createHash('sha1').update('tree '+singleBytes.length+'\0').update(singleBytes).digest('hex');
assert.equal(nativeTreeOid([{path:'a',mode:'100644',blob:sha('a')}]),singleOid);
const nativeExpected={...envelope,treeOid:nativeTreeOid(fixture.tree),truncated:false};
assert.equal(verifyNativeTreeEnvelope(fixture,nativeExpected).candidate,true);
const nativeCases=[
 m=>m.tree.reverse(),
 m=>m.tree.pop(),
 m=>m.tree[0].blob=sha('changed'),
 m=>m.tree.push({...m.tree[0]}),
 m=>m.tree.push({path:'scripts',mode:'100644',blob:sha('collision')}),
 m=>m.tree[0].mode='160000',
 m=>m.roots=[dep]
];
for(const [i,mutate] of nativeCases.entries()){
  const m=structuredClone(fixture);mutate(m);
  const r=verifyNativeTreeEnvelope(m,nativeExpected);
  assert.equal(r.candidate,i===0);
  assert.equal(r.bypassAuthorized,false);
  assert.equal(r.closureProven,false);
  assert.equal(r.recommendation,'full');
}
for(const e of [{...nativeExpected,truncated:true},{...nativeExpected,truncated:undefined},{...nativeExpected,treeOid:'0'.repeat(40)},null])
  assert.equal(verifyNativeTreeEnvelope(fixture,e).candidate,false);
console.log('Synthetic native tree cases passed:',2+nativeCases.length+4);

// Derive a complete path delta from two independently pinned restricted trees.
// Add/delete pairs are deliberately not inferred to be renames; both fail closed.
export function deriveTreeDelta(base, head, expected) {
  if (!expected || expected.baseTruncated!==false || expected.headTruncated!==false ||
      !oid(expected.baseTreeOid) || !oid(expected.headTreeOid) ||
      nativeTreeOid(base)!==expected.baseTreeOid || nativeTreeOid(head)!==expected.headTreeOid) return null;
  const a=new Map(base.map(e=>[e.path,e])), b=new Map(head.map(e=>[e.path,e]));
  return [...new Set([...a.keys(),...b.keys()])].sort().flatMap(path=>
    a.get(path)?.blob===b.get(path)?.blob && a.get(path)?.mode===b.get(path)?.mode
      ? [] : [{path,status:!a.has(path)?'added':!b.has(path)?'removed':'modified'}]);
}
export function verifyDerivedDelta(m, base, expected) {
  const fail={candidate:false,reason:'unverified or inconsistent tree delta',closureProven:false,bypassAuthorized:false,recommendation:'full'};
  if(!m || !expected || expected.headTreeOid!==expected.treeOid) return fail;
  const diff=deriveTreeDelta(base,m.tree,expected);
  if(!diff || !Array.isArray(m.diff) || m.diff.length!==diff.length ||
     diff.some(d=>!m.diff.some(x=>x && x.path===d.path && x.status===d.status))) return fail;
  return verifyNativeTreeEnvelope({...m,diff},expected);
}
const deltaBase=fixture.tree.map(e=>e.path===census?{...e,blob:sha('old census')}:e);
const deltaExpected={...nativeExpected,baseTreeOid:nativeTreeOid(deltaBase),headTreeOid:nativeExpected.treeOid,baseTruncated:false,headTruncated:false};
assert.deepEqual(deriveTreeDelta(deltaBase,fixture.tree,deltaExpected),fixture.diff);
assert.equal(verifyDerivedDelta(fixture,deltaBase,deltaExpected).candidate,true);
assert.equal(verifyDerivedDelta({...fixture,diff:[]},deltaBase,deltaExpected).candidate,false);
assert.equal(verifyDerivedDelta(fixture,deltaBase.slice(1),deltaExpected).candidate,false);
assert.equal(verifyDerivedDelta(fixture,deltaBase,{...deltaExpected,baseTruncated:true}).candidate,false);
assert.equal(verifyDerivedDelta(fixture,deltaBase,{...deltaExpected,headTruncated:true}).candidate,false);
const mixedBase=deltaBase.map(e=>e.path===dep?{...e,blob:sha('old dependency')}:e);
const mixedExpected={...deltaExpected,baseTreeOid:nativeTreeOid(mixedBase)};
const mixedDiff=deriveTreeDelta(mixedBase,fixture.tree,mixedExpected);
assert.equal(mixedDiff.length,2);
assert.equal(verifyDerivedDelta(fixture,mixedBase,mixedExpected).candidate,false);
assert.equal(verifyDerivedDelta({...fixture,diff:mixedDiff},mixedBase,mixedExpected).candidate,false);
const removedBase=[...deltaBase,{path:'removed.js',mode:'100644',blob:sha('removed')}];
const removedExpected={...deltaExpected,baseTreeOid:nativeTreeOid(removedBase)};
const removedDiff=deriveTreeDelta(removedBase,fixture.tree,removedExpected);
assert.ok(removedDiff.some(d=>d.status==='removed'));
assert.equal(verifyDerivedDelta({...fixture,diff:removedDiff},removedBase,removedExpected).candidate,false);
console.log('Synthetic derived delta assertions passed');

 // Synthetic commit object binding. External event identities still require trusted custody.
function commitOid(raw) {
  return createHash('sha1').update('commit '+Buffer.byteLength(raw)+'\0').update(raw).digest('hex');
}
function boundCommitTree(raw, expectedOid) {
  if(typeof raw!=='string'||!oid(expectedOid)||commitOid(raw)!==expectedOid) return null;
  const split=raw.indexOf('\n\n');
  if(split<0) return null;
  const headers=raw.slice(0,split).split('\n');
  const trees=headers.filter(x=>x.startsWith('tree '));
  if(trees.length!==1||headers[0]!==trees[0]||!oid(trees[0].slice(5))) return null;
  return trees[0].slice(5);
}
export function verifyCommitBoundDelta(m,base,expected,event,objects) {
  const fail={candidate:false,reason:'unverified synthetic event commit binding',closureProven:false,bypassAuthorized:false,recommendation:'full'};
  if(!m||!expected||!event||!objects||event.kind!=='push'||event.forced!==false||
     !oid(event.before)||!oid(event.after)||event.before===event.after||
     event.after!==m.checkout||event.after!==expected.checkout||
     boundCommitTree(objects.base,event.before)!==expected.baseTreeOid||
     boundCommitTree(objects.head,event.after)!==expected.headTreeOid) return fail;
  // Restricted direct-parent push only; other event shapes remain unresolved.
  const parents=objects.head.slice(0,objects.head.indexOf('\n\n')).split('\n').filter(x=>x.startsWith('parent '));
  if(parents.length!==1||parents[0]!=='parent '+event.before) return fail;
  return verifyDerivedDelta(m,base,expected);
}
const syntheticCommit=(tree,parent)=>'tree '+tree+'\n'+(parent?'parent '+parent+'\n':'')+'author Test <test@example.invalid> 0 +0000\ncommitter Test <test@example.invalid> 0 +0000\n\nfixture\n';
const commitBase=syntheticCommit(deltaExpected.baseTreeOid);
const commitHead=syntheticCommit(deltaExpected.headTreeOid,commitOid(commitBase));
const commitEvent={kind:'push',forced:false,before:commitOid(commitBase),after:commitOid(commitHead)};
const commitObjects={base:commitBase,head:commitHead};
const commitManifest={...fixture,checkout:commitEvent.after,diffCheckout:commitEvent.after};
const commitExpected={...deltaExpected,checkout:commitEvent.after};
assert.equal(verifyCommitBoundDelta(commitManifest,deltaBase,commitExpected,commitEvent,commitObjects).candidate,true);
for(const [event,objects,expected] of [
 [{...commitEvent,before:'0'.repeat(40)},commitObjects,commitExpected],
 [{...commitEvent,after:'0'.repeat(40)},commitObjects,commitExpected],
 [{...commitEvent,forced:true},commitObjects,commitExpected],
 [{...commitEvent,kind:'pull_request'},commitObjects,commitExpected],
 [commitEvent,{...commitObjects,head:commitHead+'tampered'},commitExpected],
 [commitEvent,commitObjects,{...commitExpected,baseTreeOid:deltaExpected.headTreeOid}],
 [commitEvent,commitObjects,{...commitExpected,checkout:'0'.repeat(40)}],
 [commitEvent,{...commitObjects,base:null},commitExpected]
]) {
 const result=verifyCommitBoundDelta(commitManifest,deltaBase,expected,event,objects);
 assert.equal(result.candidate,false);
 assert.equal(result.bypassAuthorized,false);
 assert.equal(result.recommendation,'full');
}
console.log('Synthetic commit binding assertions passed');

 // Independent native Git oracle: ephemeral synthetic object database, no network.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const oracleDir=mkdtempSync(join(tmpdir(),'c34-git-oracle-'));
try {
  const env={...process.env};
  for(const key of Object.keys(env)) if(key.startsWith('GIT_')) delete env[key];
  Object.assign(env,{GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_AUTHOR_NAME:'Fixture',GIT_AUTHOR_EMAIL:'fixture@example.invalid',GIT_COMMITTER_NAME:'Fixture',GIT_COMMITTER_EMAIL:'fixture@example.invalid',GIT_AUTHOR_DATE:'2001-01-01T00:00:00Z',GIT_COMMITTER_DATE:'2001-01-01T00:00:00Z'});
  const git=(args,input)=>execFileSync('git',args,{cwd:oracleDir,env,input,encoding:'utf8',stdio:['pipe','pipe','pipe']});
  git(['init','--quiet','--object-format=sha1']);
  const entries=['a.txt','a/x','a/z','a0','z'].map(path=>{
    const blob=git(['hash-object','-w','--stdin'],path).trim();
    assert.equal(blob,sha(path));
    return {path,blob,mode:'100644'};
  });
  git(['update-index','--index-info'],entries.map(e=>e.mode+' '+e.blob+'\t'+e.path+'\n').join(''));
  const tree=git(['write-tree']).trim();
  assert.equal(nativeTreeOid(entries),tree);
  assert.equal(nativeTreeOid([...entries].reverse()),tree);
  assert.notEqual(nativeTreeOid(entries.slice(1)),tree);
  const base=git(['commit-tree',tree], 'base fixture\n').trim();
  const head=git(['commit-tree',tree,'-p',base], 'head fixture\n').trim();
  for(const id of [base,head]){
    const raw=git(['cat-file','commit',id]);
    assert.equal(commitOid(raw),id);
    assert.equal(boundCommitTree(raw,id),tree);
    assert.equal(boundCommitTree(raw+'tampered',id),null);
  }
  const records = entries.slice(0, 2).map(entry => ({
    ...entry, reviewed: true, edges: [], unresolved: [], dynamicUnknown: false, generatedUnknown: false,
  }));
  records[0].edges.push(records[1].path);
  const evidence = { cwd: oracleDir, commit: head, tree, roots: [records[0].path], records };
  const positive = readDependencyEvidence(evidence);
  assert.equal(positive.inventoryValid, true);
  assert.equal(positive.commit, head);
  assert.equal(positive.tree, tree);
  assert.deepEqual(positive.nodes, records);
  // Use real fixture object identities. Set closure only on the synthetic
  // control so the revision check is the deciding condition.
  const { classify, blob: classifierBlob, job: classifierJob } = await import('./test_c34_ci_filter_current_independent.mjs');
  const docsEvent = {
    event: 'pull_request', sameRepo: true, attempt: 1, cancelled: false,
    forcePush: false, baseStable: true, complete: true, workflowBlob: classifierBlob,
    total: 1, files: [{ path: 'docs/a.md', status: 'modified' }],
    head, headTree: tree,
  };
  const staleEvidence = readDependencyEvidence({ ...evidence, commit: base });
  assert.equal(staleEvidence.inventoryValid, true);
  assert.equal(staleEvidence.commit, base);
  assert.equal(staleEvidence.tree, tree);
  assert.notEqual(base, head);
  const fullDecision = { recommendation: 'full', signedAcceptance: false, job: classifierJob, eligible: true };
  assert.deepEqual(classify({ ...docsEvent, dependencyEvidence: { ...positive, closureProven: true } }),
    { ...fullDecision, sourceOnlyCandidate: true });
  assert.deepEqual(classify({ ...docsEvent, dependencyEvidence: staleEvidence }), fullDecision);
  assert.deepEqual(classify({ ...docsEvent, dependencyEvidence: { ...staleEvidence, closureProven: true } }),
    fullDecision);
  console.log('Adapter-to-classifier revision regression: prior commit rejected even with identical tree');

  // Change a docs blob outside the reviewed dependency records.
  const docsPath = docsEvent.files[0].path;
  let docsParent = head;
  const docsRevisions = ['original synthetic docs', 'updated synthetic docs'].map(content => {
    const blob = git(['hash-object', '-w', '--stdin'], content).trim();
    git(['update-index', '--index-info'], '100644 ' + blob + '\t' + docsPath + '\n');
    const tree = git(['write-tree']).trim();
    const commit = git(['commit-tree', tree, '-p', docsParent], content + '\n').trim();
    docsParent = commit;
    return { commit, tree };
  });
  const [priorDocsRevision, currentDocsRevision] = docsRevisions;
  assert.notEqual(priorDocsRevision.tree, currentDocsRevision.tree);
  assert.equal(git(['diff', '--name-status', priorDocsRevision.commit, currentDocsRevision.commit]).trim(),
    'M\t' + docsPath);
  const priorDocsEvidence = readDependencyEvidence({ ...evidence, ...priorDocsRevision });
  const currentDocsEvidence = readDependencyEvidence({ ...evidence, ...currentDocsRevision });
  assert.equal(priorDocsEvidence.inventoryValid, true);
  assert.equal(currentDocsEvidence.inventoryValid, true);
  assert.deepEqual(priorDocsEvidence.nodes, currentDocsEvidence.nodes);
  const currentDocsEvent = { ...docsEvent, head: currentDocsRevision.commit, headTree: currentDocsRevision.tree };
  assert.deepEqual(classify({ ...currentDocsEvent, dependencyEvidence: currentDocsEvidence }), fullDecision);
  assert.deepEqual(classify({ ...currentDocsEvent, dependencyEvidence: { ...currentDocsEvidence, closureProven: true } }),
    { ...fullDecision, sourceOnlyCandidate: true });
  assert.deepEqual(classify({ ...currentDocsEvent, dependencyEvidence: { ...priorDocsEvidence, closureProven: true } }),
    fullDecision);
  assert.deepEqual(classify({
    ...currentDocsEvent,
    dependencyEvidence: { ...priorDocsEvidence, commit: currentDocsRevision.commit, closureProven: true },
  }), fullDecision);
  const shallowDir = mkdtempSync(join(oracleDir, 'shallow-docs-'));
  const shallowGit = args => git(['-C', shallowDir, ...args]).trim();
  shallowGit(['init', '--quiet', '--object-format=sha1']);
  shallowGit(['fetch', '--quiet', '--depth=1', oracleDir, currentDocsRevision.commit]);
  shallowGit(['checkout', '--quiet', '--detach', 'FETCH_HEAD']);
  assert.equal(shallowGit(['rev-parse', '--is-shallow-repository']), 'true');
  assert.equal(shallowGit(['rev-parse', 'HEAD']), currentDocsRevision.commit);
  assert.throws(() => shallowGit(['cat-file', '-e', priorDocsRevision.commit]), { status: 1 });
  const shallowEvidence = readDependencyEvidence({ ...evidence, ...currentDocsRevision, cwd: shallowDir });
  assert.deepEqual(shallowEvidence, currentDocsEvidence);
  let complete = false;
  try {
    complete = shallowGit(['diff', '--name-status', priorDocsRevision.commit, 'HEAD']) === 'M\t' + docsPath;
  } catch (error) {
    assert.equal(error.status, 128);
  }
  assert.equal(complete, false);
  assert.deepEqual(classify({
    ...currentDocsEvent, complete,
    dependencyEvidence: { ...shallowEvidence, closureProven: true },
  }), fullDecision);
  console.log('Shallow Git checkout: missing event base retained full fallback with valid head evidence');

  const pullBase = git([
    'commit-tree', priorDocsRevision.tree, '-p', priorDocsRevision.commit,
  ], 'divergent pull request base\n').trim();
  assert.equal(git(['merge-base', pullBase, currentDocsRevision.commit]).trim(), priorDocsRevision.commit);
  shallowGit(['fetch', '--quiet', '--depth=1', oracleDir, pullBase]);
  assert.equal(shallowGit(['cat-file', '-t', pullBase]), 'commit');
  assert.equal(shallowGit(['cat-file', '-t', currentDocsRevision.commit]), 'commit');
  assert.throws(() => shallowGit(['cat-file', '-e', priorDocsRevision.commit]), { status: 1 });
  assert.throws(() => shallowGit(['merge-base', pullBase, 'HEAD']), { status: 1 });
  const expectedDocsDiff = 'M\t' + docsPath;
  assert.equal(shallowGit(['diff', '--name-status', pullBase, 'HEAD']), expectedDocsDiff);
  let pullDiffComplete = false;
  try {
    pullDiffComplete = shallowGit(['diff', '--name-status', pullBase + '...HEAD']) === expectedDocsDiff;
  } catch (error) {
    assert.equal(error.status, 128);
    assert.match(error.stderr, /no merge base/i);
  }
  assert.equal(pullDiffComplete, false);
  assert.deepEqual(classify({
    ...currentDocsEvent, complete: pullDiffComplete,
    dependencyEvidence: { ...shallowEvidence, closureProven: true },
  }), fullDecision);
  console.log('Shallow pull request: both endpoints present, missing merge base retained full fallback');
  shallowGit(['fetch', '--quiet', '--unshallow', oracleDir, pullBase, currentDocsRevision.commit]);
  assert.equal(shallowGit(['rev-parse', '--is-shallow-repository']), 'false');
  assert.equal(shallowGit(['rev-parse', 'HEAD']), currentDocsRevision.commit);
  assert.equal(shallowGit(['merge-base', '--all', pullBase, 'HEAD']), priorDocsRevision.commit);
  const restoredDiff = shallowGit(['diff', '--name-status', pullBase + '...HEAD']);
  assert.equal(restoredDiff, expectedDocsDiff);
  const restoredEvidence = readDependencyEvidence({ ...evidence, ...currentDocsRevision, cwd: shallowDir });
  assert.deepEqual(restoredEvidence, shallowEvidence);
  assert.equal(restoredEvidence.bypassAuthorized, false);
  const restoredEvent = { ...currentDocsEvent, complete: restoredDiff === expectedDocsDiff };
  assert.deepEqual(classify({ ...restoredEvent, dependencyEvidence: restoredEvidence }), fullDecision);
  assert.deepEqual(classify({
    ...restoredEvent, dependencyEvidence: { ...restoredEvidence, closureProven: true },
  }), { ...fullDecision, sourceOnlyCandidate: true });
  console.log('Restored pull request history: three-dot diff recovered; full fallback retained');
  const baseOnlyPath = 'base-only.txt';
  const baseOnlyBlob = git(['hash-object', '-w', '--stdin'], 'synthetic base-only edit').trim();
  const divergentTree = git(['mktree'],
    git(['ls-tree', priorDocsRevision.tree]) + '100644 blob ' + baseOnlyBlob + '\t' + baseOnlyPath + '\n',
  ).trim();
  const divergentBase = git([
    'commit-tree', divergentTree, '-p', priorDocsRevision.commit,
  ], 'add a file on the base side only\n').trim();
  assert.equal(git(['merge-base', '--all', divergentBase, currentDocsRevision.commit]).trim(),
    priorDocsRevision.commit);
  const directDiff = git(['diff', '--name-status', '--no-renames', divergentBase, currentDocsRevision.commit]).trim();
  const pullRequestDiff = git(['diff', '--name-status', '--no-renames',
    divergentBase + '...' + currentDocsRevision.commit]).trim();
  assert.deepEqual(directDiff.split('\n'), ['D\t' + baseOnlyPath, expectedDocsDiff]);
  assert.equal(pullRequestDiff, expectedDocsDiff);
  const divergentEvent = { ...restoredEvent, base: divergentBase };
  assert.deepEqual(classify({ ...divergentEvent, dependencyEvidence: restoredEvidence }), fullDecision);
  assert.deepEqual(classify({
    ...divergentEvent, dependencyEvidence: { ...restoredEvidence, closureProven: true },
  }), { ...fullDecision, sourceOnlyCandidate: true });
  console.log('Divergent pull request: direct diff includes base-only path; three-dot diff lists only the PR change');



  const [rootRecord, changedRecord] = records;
  const changedBlob = git(['hash-object', '-w', '--stdin'], 'updated synthetic dependency').trim();
  git(['update-index', '--index-info'], changedRecord.mode + ' ' + changedBlob + '\t' + changedRecord.path + '\n');
  const changedTree = git(['write-tree']).trim();
  const changedHead = git(['commit-tree', changedTree, '-p', currentDocsRevision.commit], 'update dependency\n').trim();
  const changedEvidenceInput = { ...evidence, commit: changedHead, tree: changedTree };
  const staleBlobEvidence = readDependencyEvidence(changedEvidenceInput);
  assert.equal(staleBlobEvidence.commit, changedHead);
  assert.equal(staleBlobEvidence.tree, changedTree);
  assert.equal(staleBlobEvidence.inventoryValid, false);
  assert.deepEqual(staleBlobEvidence.issues, [
    { kind: 'path-pin-mismatch', path: changedRecord.path },
    { kind: 'missing-edge-target', path: rootRecord.path, target: changedRecord.path },
  ]);
  const freshBlobEvidence = readDependencyEvidence({
    ...changedEvidenceInput, records: [rootRecord, { ...changedRecord, blob: changedBlob }],
  });
  assert.equal(freshBlobEvidence.inventoryValid, true);
  // Hold the synthetic docs candidate constant to isolate the evidence gate.
  const matchingRevisionEvent = { ...docsEvent, head: changedHead, headTree: changedTree };
  assert.deepEqual(classify({
    ...matchingRevisionEvent, dependencyEvidence: { ...staleBlobEvidence, closureProven: true },
  }), fullDecision);
  assert.deepEqual(classify({
    ...matchingRevisionEvent, dependencyEvidence: { ...freshBlobEvidence, closureProven: true },
  }), { ...fullDecision, sourceOnlyCandidate: true });
  console.log('Adapter-to-classifier blob regression: matching revision cannot validate a stale dependency pin');
  git(['read-tree', priorDocsRevision.tree]);
  git(['update-index', '--index-info'], changedRecord.mode + ' ' + changedBlob + '\t' + changedRecord.path + '\n');
  const dependencyBaseTree = git(['write-tree']).trim();
  git(['read-tree', changedTree]);
  const dependencyBase = git([
    'commit-tree', dependencyBaseTree, '-p', priorDocsRevision.commit,
  ], 'update dependency on base only\n').trim();
  assert.equal(git(['diff', '--name-status', dependencyBase + '...' + currentDocsRevision.commit]).trim(),
    expectedDocsDiff);
  const mergeTree = git(['merge-tree', '--write-tree', dependencyBase, currentDocsRevision.commit]).trim();
  assert.equal(mergeTree, changedTree);
  assert.notEqual(mergeTree, currentDocsRevision.tree);
  assert.equal(git(['rev-parse', mergeTree + ':' + changedRecord.path]).trim(), changedBlob);
  const mergeCommit = git([
    'commit-tree', mergeTree, '-p', dependencyBase, '-p', currentDocsRevision.commit,
  ], 'synthetic merge result\n').trim();
  const mergeEvent = { ...currentDocsEvent, head: mergeCommit, headTree: mergeTree };
  assert.deepEqual(classify({
    ...mergeEvent, dependencyEvidence: { ...currentDocsEvidence, closureProven: true },
  }), fullDecision);
  const staleMergeEvidence = readDependencyEvidence({ ...evidence, commit: mergeCommit, tree: mergeTree });
  assert.equal(staleMergeEvidence.inventoryValid, false);
  assert.deepEqual(staleMergeEvidence.issues, staleBlobEvidence.issues);
  assert.equal(staleMergeEvidence.bypassAuthorized, false);
  console.log('Synthetic merge result: base-only dependency change invalidates the head pin');
  const refreshedMergeRecords = [rootRecord, { ...changedRecord, blob: changedBlob }];
  const refreshedMergeEvidence = readDependencyEvidence({
    ...evidence, commit: mergeCommit, tree: mergeTree, records: refreshedMergeRecords,
  });
  assert.equal(refreshedMergeEvidence.commit, mergeCommit);
  assert.equal(refreshedMergeEvidence.tree, mergeTree);
  assert.deepEqual(refreshedMergeEvidence.nodes, refreshedMergeRecords);
  assert.deepEqual(refreshedMergeEvidence.issues, []);
  assert.equal(refreshedMergeEvidence.inventoryValid, true);
  assert.equal(refreshedMergeEvidence.closureProven, false);
  assert.equal(refreshedMergeEvidence.bypassAuthorized, false);
  assert.deepEqual(classify({ ...mergeEvent, dependencyEvidence: refreshedMergeEvidence }), fullDecision);
  console.log('Refreshed merge pin verified the inventory and retained full signed fallback');
  const conflictingBlob = git(['hash-object', '-w', '--stdin'], 'different synthetic dependency update').trim();
  git(['update-index', '--index-info'],
    changedRecord.mode + ' ' + conflictingBlob + '\t' + changedRecord.path + '\n');
  const conflictingTree = git(['write-tree']).trim();
  git(['read-tree', changedTree]);
  const conflictingHead = git([
    'commit-tree', conflictingTree, '-p', currentDocsRevision.commit,
  ], 'update the same dependency on the pull request side\n').trim();
  assert.throws(() => git(['merge-tree', '--write-tree', dependencyBase, conflictingHead]), error => {
    assert.equal(error.status, 1);
    assert.match(error.stdout, /^[0-9a-f]{40}\n/);
    assert.ok(error.stdout.includes('CONFLICT') && error.stdout.includes(changedRecord.path));
    return true;
  });
  // Git emits a tree ID even for this failed merge. Only a successful merge
  // can supply a verified event tree to the classifier.
  assert.deepEqual(classify({
    ...mergeEvent, headTree: undefined, dependencyEvidence: {
      ...refreshedMergeEvidence, closureProven: true,
    },
  }), fullDecision);
  console.log('Conflicted merge emitted a tree ID but supplied no verified tree; full fallback retained');
  assert.ok(records.every(({ path }) => path !== docsPath));
  git(['read-tree', priorDocsRevision.tree]);
  const baseDocsBlob = git(['hash-object', '-w', '--stdin'], 'different base-side docs update').trim();
  git(['update-index', '--index-info'], '100644 ' + baseDocsBlob + '\t' + docsPath + '\n');
  const baseDocsTree = git(['write-tree']).trim();
  git(['read-tree', changedTree]);
  const baseDocsCommit = git([
    'commit-tree', baseDocsTree, '-p', priorDocsRevision.commit,
  ], 'conflicting documentation update on base\n').trim();
  const baseDocsEvidence = readDependencyEvidence({ ...evidence, commit: baseDocsCommit, tree: baseDocsTree });
  assert.equal(baseDocsEvidence.inventoryValid, true);
  assert.deepEqual(baseDocsEvidence.nodes, currentDocsEvidence.nodes);
  assert.throws(() => git(['merge-tree', '--write-tree', baseDocsCommit, currentDocsRevision.commit]), error => {
    assert.equal(error.status, 1);
    assert.ok(error.stdout.includes('CONFLICT') && error.stdout.includes(docsPath));
    return true;
  });
  assert.deepEqual(classify({
    ...currentDocsEvent, headTree: undefined,
    dependencyEvidence: { ...currentDocsEvidence, closureProven: true },
  }), fullDecision);
  console.log('Documentation conflict outside the pinned inventory retained full signed fallback');
  git(['read-tree', currentDocsRevision.tree]);
  const resolvedDocsBlob = git(['hash-object', '-w', '--stdin'], 'combined documentation resolution').trim();
  git(['update-index', '--index-info'], '100644 ' + resolvedDocsBlob + '\t' + docsPath + '\n');
  const resolvedDocsTree = git(['write-tree']).trim();
  git(['read-tree', changedTree]);
  const resolvedDocsCommit = git([
    'commit-tree', resolvedDocsTree, '-p', baseDocsCommit, '-p', currentDocsRevision.commit,
  ], 'resolve synthetic documentation conflict\n').trim();
  assert.notEqual(resolvedDocsTree, currentDocsRevision.tree);
  const resolvedDocsEvidence = readDependencyEvidence({
    ...evidence, commit: resolvedDocsCommit, tree: resolvedDocsTree,
  });
  assert.equal(resolvedDocsEvidence.inventoryValid, true);
  assert.deepEqual(resolvedDocsEvidence.nodes, currentDocsEvidence.nodes);
  assert.equal(resolvedDocsEvidence.bypassAuthorized, false);
  const resolvedDocsEvent = { ...currentDocsEvent, head: resolvedDocsCommit, headTree: resolvedDocsTree };
  assert.deepEqual(classify({
    ...resolvedDocsEvent, dependencyEvidence: { ...currentDocsEvidence, closureProven: true },
  }), fullDecision);
  assert.deepEqual(classify({ ...resolvedDocsEvent, dependencyEvidence: resolvedDocsEvidence }), fullDecision);
  assert.deepEqual(classify({
    ...resolvedDocsEvent, dependencyEvidence: { ...resolvedDocsEvidence, closureProven: true },
  }), { ...fullDecision, sourceOnlyCandidate: true });
  console.log('Resolved docs conflict required rebinding unchanged pins to the new merge revision');
  git(['read-tree', resolvedDocsTree]);
  git(['update-index', '--index-info'],
    changedRecord.mode + ' ' + changedBlob + '\t' + changedRecord.path + '\n');
  const resolvedDependencyTree = git(['write-tree']).trim();
  git(['read-tree', changedTree]);
  const resolvedDependencyCommit = git([
    'commit-tree', resolvedDependencyTree, '-p', baseDocsCommit, '-p', currentDocsRevision.commit,
  ], 'resolve docs and edit the pinned dependency\n').trim();
  const resolutionInput = { ...evidence, commit: resolvedDependencyCommit, tree: resolvedDependencyTree };
  const staleResolution = readDependencyEvidence(resolutionInput);
  assert.equal(staleResolution.commit, resolvedDependencyCommit);
  assert.equal(staleResolution.tree, resolvedDependencyTree);
  assert.equal(staleResolution.inventoryValid, false);
  assert.deepEqual(staleResolution.issues, staleBlobEvidence.issues);
  const refreshedResolution = readDependencyEvidence({ ...resolutionInput, records: refreshedMergeRecords });
  assert.equal(refreshedResolution.inventoryValid, true);
  assert.deepEqual(refreshedResolution.nodes, refreshedMergeRecords);
  assert.equal(refreshedResolution.bypassAuthorized, false);
  const resolutionEvent = { ...currentDocsEvent, head: resolvedDependencyCommit, headTree: resolvedDependencyTree };
  assert.deepEqual(classify({
    ...resolutionEvent, dependencyEvidence: { ...staleResolution, closureProven: true },
  }), fullDecision);
  assert.deepEqual(classify({ ...resolutionEvent, dependencyEvidence: refreshedResolution }), fullDecision);
  console.log('Resolved merge with changed dependency rejected stale pin and verified refreshed inventory');
  const relocatedPath = 'relocated-merge-dependency.txt';
  git(['read-tree', resolvedDocsTree]);
  git(['update-index', '--force-remove', '--', changedRecord.path]);
  git(['update-index', '--index-info'],
    changedRecord.mode + ' ' + changedRecord.blob + '\t' + relocatedPath + '\n');
  const relocatedMergeTree = git(['write-tree']).trim();
  git(['read-tree', changedTree]);
  assert.equal(git(['rev-parse', relocatedMergeTree + ':' + relocatedPath]).trim(), changedRecord.blob);
  assert.equal(git(['ls-tree', relocatedMergeTree, '--', changedRecord.path]).trim(), '');
  const relocatedMergeCommit = git([
    'commit-tree', relocatedMergeTree, '-p', baseDocsCommit, '-p', currentDocsRevision.commit,
  ], 'resolve docs and relocate the unchanged dependency\n').trim();
  const relocatedEvidence = readDependencyEvidence({
    ...evidence, commit: relocatedMergeCommit, tree: relocatedMergeTree,
  });
  assert.equal(relocatedEvidence.inventoryValid, false);
  assert.deepEqual(relocatedEvidence.issues, staleBlobEvidence.issues);
  assert.equal(relocatedEvidence.bypassAuthorized, false);
  assert.deepEqual(classify({
    ...currentDocsEvent, head: relocatedMergeCommit, headTree: relocatedMergeTree,
    dependencyEvidence: { ...relocatedEvidence, closureProven: true },
  }), fullDecision);
  console.log('Resolved merge relocation: identical bytes did not satisfy the original dependency path');
  const relocatedPin = { ...changedRecord, path: relocatedPath };
  const relocatedInput = { ...evidence, commit: relocatedMergeCommit, tree: relocatedMergeTree };
  const staleEdge = readDependencyEvidence({ ...relocatedInput, records: [rootRecord, relocatedPin] });
  assert.deepEqual(staleEdge.nodes, [rootRecord, relocatedPin]);
  assert.equal(staleEdge.inventoryValid, false);
  assert.deepEqual(staleEdge.issues, [
    { kind: 'missing-edge-target', path: rootRecord.path, target: changedRecord.path },
  ]);
  const updatedRoot = { ...rootRecord, edges: [relocatedPath] };
  const updatedEdge = readDependencyEvidence({ ...relocatedInput, records: [updatedRoot, relocatedPin] });
  assert.equal(updatedEdge.inventoryValid, true);
  assert.deepEqual(updatedEdge.issues, []);
  assert.equal(updatedEdge.bypassAuthorized, false);
  const relocatedEvent = { ...currentDocsEvent, head: relocatedMergeCommit, headTree: relocatedMergeTree };
  assert.deepEqual(classify({
    ...relocatedEvent, dependencyEvidence: { ...staleEdge, closureProven: true },
  }), fullDecision);
  assert.deepEqual(classify({ ...relocatedEvent, dependencyEvidence: updatedEdge }), fullDecision);
  console.log('Updated relocation pin still requires updating the dependency edge');
  const secondParent = { ...rootRecord, ...entries[2] };
  const partialRelocation = {
    ...relocatedInput, roots: [rootRecord.path, secondParent.path],
    records: [updatedRoot, secondParent, relocatedPin],
  };
  const partialEvidence = readDependencyEvidence(partialRelocation);
  assert.equal(partialEvidence.inventoryValid, false);
  assert.deepEqual(partialEvidence.issues, [
    { kind: 'missing-edge-target', path: secondParent.path, target: changedRecord.path },
  ]);
  const completeRelocation = readDependencyEvidence({
    ...partialRelocation, records: [updatedRoot, { ...secondParent, edges: [relocatedPath] }, relocatedPin],
  });
  assert.equal(completeRelocation.inventoryValid, true);
  assert.equal(completeRelocation.bypassAuthorized, false);
  assert.deepEqual(classify({
    ...relocatedEvent, dependencyEvidence: { ...partialEvidence, closureProven: true },
  }), fullDecision);
  assert.deepEqual(classify({ ...relocatedEvent, dependencyEvidence: completeRelocation }), fullDecision);
  console.log('Relocation with multiple parents requires updating every incoming edge');
  const staleDestination = readDependencyEvidence({
    ...partialRelocation,
    records: [updatedRoot, { ...secondParent, edges: [relocatedPath] }, { ...relocatedPin, blob: changedBlob }],
  });
  assert.equal(staleDestination.inventoryValid, false);
  assert.deepEqual(staleDestination.issues, [
    { kind: 'path-pin-mismatch', path: relocatedPath },
    { kind: 'missing-edge-target', path: updatedRoot.path, target: relocatedPath },
    { kind: 'missing-edge-target', path: secondParent.path, target: relocatedPath },
  ]);
  assert.equal(staleDestination.bypassAuthorized, false);
  assert.deepEqual(classify({
    ...relocatedEvent, dependencyEvidence: { ...staleDestination, closureProven: true },
  }), fullDecision);
  console.log('Relocation with updated edges still rejects a stale destination blob');
  git(['read-tree', relocatedMergeTree]);
  const relocatedExecutableMode = '100755';
  assert.equal(relocatedPin.mode, '100644');
  git(['update-index', '--index-info'], relocatedExecutableMode + ' ' + relocatedPin.blob + '\t' + relocatedPath + '\n');
  const relocatedExecutableTree = git(['write-tree']).trim();
  git(['read-tree', changedTree]);
  assert.equal(git(['rev-parse', relocatedExecutableTree + ':' + relocatedPath]).trim(), relocatedPin.blob);
  const relocatedExecutableCommit = git([
    'commit-tree', relocatedExecutableTree, '-p', relocatedMergeCommit,
  ], 'change only the relocated dependency mode\n').trim();
  const relocatedExecutableInput = {
    ...partialRelocation, commit: relocatedExecutableCommit, tree: relocatedExecutableTree,
  };
  const fixedSecondParent = { ...secondParent, edges: [relocatedPath] };
  const staleMode = readDependencyEvidence({
    ...relocatedExecutableInput, records: [updatedRoot, fixedSecondParent, relocatedPin],
  });
  assert.equal(staleMode.inventoryValid, false);
  assert.deepEqual(staleMode.issues, staleDestination.issues);
  const refreshedMode = readDependencyEvidence({
    ...relocatedExecutableInput, records: [updatedRoot, fixedSecondParent, { ...relocatedPin, mode: relocatedExecutableMode }],
  });
  assert.equal(refreshedMode.inventoryValid, true);
  assert.equal(refreshedMode.bypassAuthorized, false);
  assert.deepEqual(classify({
    ...relocatedEvent, head: relocatedExecutableCommit, headTree: relocatedExecutableTree,
    dependencyEvidence: { ...staleMode, closureProven: true },
  }), fullDecision);
  console.log('Relocated dependency executable bit invalidates a pin with identical blob bytes');
  git(['read-tree', relocatedMergeTree]);
  git(['update-index', '--index-info'], '120000 ' + relocatedPin.blob + '\t' + relocatedPath + '\n');
  const relocatedSymlinkTree = git(['write-tree']).trim();
  git(['read-tree', changedTree]);
  assert.equal(git(['ls-tree', relocatedSymlinkTree, '--', relocatedPath]).trim(),
    '120000 blob ' + relocatedPin.blob + '\t' + relocatedPath);
  const relocatedSymlinkCommit = git([
    'commit-tree', relocatedSymlinkTree, '-p', relocatedMergeCommit,
  ], 'record relocated blob as a symlink\n').trim();
  const relocatedSymlinkEvidence = readDependencyEvidence({
    ...partialRelocation, commit: relocatedSymlinkCommit, tree: relocatedSymlinkTree,
    records: [updatedRoot, fixedSecondParent, relocatedPin],
  });
  assert.equal(relocatedSymlinkEvidence.inventoryValid, false);
  assert.deepEqual(relocatedSymlinkEvidence.issues, staleDestination.issues);
  assert.equal(relocatedSymlinkEvidence.bypassAuthorized, false);
  assert.deepEqual(classify({
    ...relocatedEvent, head: relocatedSymlinkCommit, headTree: relocatedSymlinkTree,
    dependencyEvidence: { ...relocatedSymlinkEvidence, closureProven: true },
  }), fullDecision);
  console.log('Relocated symlink rejected despite matching regular-file blob ID');
  const declaredSymlink = readDependencyEvidence({
    ...partialRelocation, commit: relocatedSymlinkCommit, tree: relocatedSymlinkTree,
    records: [updatedRoot, fixedSecondParent, { ...relocatedPin, mode: '120000' }],
  });
  assert.equal(declaredSymlink.inventoryValid, false);
  assert.deepEqual(declaredSymlink.nodes, [updatedRoot, fixedSecondParent]);
  assert.deepEqual(declaredSymlink.issues, [{ kind: 'ambiguous-input' }, ...staleDestination.issues.slice(1)]);
  assert.equal(declaredSymlink.bypassAuthorized, false);
  assert.deepEqual(classify({
    ...relocatedEvent, head: relocatedSymlinkCommit, headTree: relocatedSymlinkTree,
    dependencyEvidence: { ...declaredSymlink, closureProven: true },
  }), fullDecision);
  console.log('Explicit symlink mode leaves both relocated dependency edges unresolved');
  const restoredFileCommit = git([
    'commit-tree', relocatedMergeTree, '-p', relocatedSymlinkCommit,
  ], 'restore relocated regular file\n').trim();
  const restoredFileEvidence = readDependencyEvidence({
    ...partialRelocation, commit: restoredFileCommit, tree: relocatedMergeTree,
    records: [updatedRoot, fixedSecondParent, relocatedPin],
  });
  assert.equal(restoredFileEvidence.inventoryValid, true);
  assert.deepEqual(restoredFileEvidence.issues, []);
  assert.deepEqual(restoredFileEvidence.nodes, [updatedRoot, fixedSecondParent, relocatedPin]);
  assert.equal(restoredFileEvidence.bypassAuthorized, false);
  assert.deepEqual(classify({
    ...relocatedEvent, head: restoredFileCommit, dependencyEvidence: restoredFileEvidence,
  }), fullDecision);
  console.log('Restoring the relocated regular file resolves both incoming edges');
  assert.notEqual(restoredFileCommit, relocatedMergeCommit);
  assert.equal(completeRelocation.commit, relocatedMergeCommit);
  assert.equal(completeRelocation.tree, restoredFileEvidence.tree);
  const restoredFileEvent = { ...relocatedEvent, head: restoredFileCommit };
  assert.deepEqual(classify({
    ...restoredFileEvent, dependencyEvidence: { ...completeRelocation, closureProven: true },
  }), fullDecision);
  assert.deepEqual(classify({
    ...restoredFileEvent, dependencyEvidence: { ...restoredFileEvidence, closureProven: true },
  }), { ...fullDecision, sourceOnlyCandidate: true });
  console.log('Restored tree rejects evidence from original regular-file commit');
  assert.deepEqual(classify({
    ...relocatedEvent, dependencyEvidence: { ...restoredFileEvidence, closureProven: true },
  }), fullDecision);
  assert.deepEqual(classify({
    ...relocatedEvent, dependencyEvidence: { ...completeRelocation, closureProven: true },
  }), { ...fullDecision, sourceOnlyCandidate: true });
  console.log('Original event rejects evidence from the later restoration commit');
















  git(['update-index', '--force-remove', '--', changedRecord.path]);
  const deletedTree = git(['write-tree']).trim();
  const deletedHead = git(['commit-tree', deletedTree, '-p', changedHead], 'delete dependency\n').trim();
  assert.equal(git(['diff', '--name-status', changedHead, deletedHead]).trim(), 'D\t' + changedRecord.path);
  const deletedEvidenceInput = { ...changedEvidenceInput, commit: deletedHead, tree: deletedTree };
  const missingEdge = { kind: 'missing-edge-target', path: rootRecord.path, target: changedRecord.path };
  const deletedEvent = { ...docsEvent, head: deletedHead, headTree: deletedTree };
  for (const [deletedRecords, issues] of [
    [[rootRecord, { ...changedRecord, blob: changedBlob }],
      [{ kind: 'path-pin-mismatch', path: changedRecord.path }, missingEdge]],
    [[rootRecord], [missingEdge]],
  ]) {
    const deletedEvidence = readDependencyEvidence({ ...deletedEvidenceInput, records: deletedRecords });
    assert.equal(deletedEvidence.commit, deletedHead);
    assert.equal(deletedEvidence.tree, deletedTree);
    assert.equal(deletedEvidence.inventoryValid, false);
    assert.deepEqual(deletedEvidence.issues, issues);
    assert.deepEqual(classify({
      ...deletedEvent, dependencyEvidence: { ...deletedEvidence, closureProven: true },
    }), fullDecision);
  }
  console.log('Adapter-to-classifier deletion regression: retained and omitted pins leave a missing dependency edge');
  const renamedRecord = { ...changedRecord, path: 'renamed-dependency.txt', blob: changedBlob };
  git(['update-index', '--index-info'], renamedRecord.mode + ' ' + renamedRecord.blob + '\t' + renamedRecord.path + '\n');
  const renamedTree = git(['write-tree']).trim();
  const renamedHead = git(['commit-tree', renamedTree, '-p', changedHead], 'rename dependency\n').trim();
  assert.equal(git(['diff', '--find-renames=100%', '--name-status', changedHead, renamedHead]).trim(),
    'R100\t' + changedRecord.path + '\t' + renamedRecord.path);
  const renamedEvidence = readDependencyEvidence({
    ...evidence, commit: renamedHead, tree: renamedTree, records: [rootRecord, renamedRecord],
  });
  assert.deepEqual(renamedEvidence.nodes, [rootRecord, renamedRecord]);
  assert.deepEqual(renamedEvidence.issues, [missingEdge]);
  assert.equal(renamedEvidence.inventoryValid, false);
  // Keep the docs candidate constant to test the unresolved edge independently of rename filtering.
  assert.deepEqual(classify({
    ...docsEvent, head: renamedHead, headTree: renamedTree,
    dependencyEvidence: { ...renamedEvidence, closureProven: true },
  }), fullDecision);
  console.log('Adapter-to-classifier rename regression: identical bytes at a new path leave the original edge unresolved');
  const absentBlobBytes = 'synthetic dependency object delivered later';
  const absentBlob = git(['hash-object', '--stdin'], absentBlobBytes).trim();
  const absentTarget = { ...changedRecord, path: 'absent-object.txt', blob: absentBlob };
  const objectRoot = { ...rootRecord, edges: [absentTarget.path] };
  const objectRecords = [objectRoot, absentTarget];
  const objectTree = git(['mktree', '--missing'], objectRecords.map(
    ({ mode, blob, path }) => mode + ' blob ' + blob + '\t' + path + '\n',
  ).join('')).trim();
  const objectHead = git(['commit-tree', objectTree, '-p', renamedHead], 'reference missing blob\n').trim();
  assert.equal(git(['rev-parse', objectHead + ':' + absentTarget.path]).trim(), absentBlob);
  const objectEvidenceInput = { ...evidence, commit: objectHead, tree: objectTree, records: objectRecords };
  const incompleteObjects = readDependencyEvidence(objectEvidenceInput);
  assert.equal(incompleteObjects.commit, objectHead);
  assert.equal(incompleteObjects.tree, objectTree);
  assert.deepEqual(incompleteObjects.issues, [
    { kind: 'missing-or-unreadable-object', path: absentTarget.path, object: absentBlob },
    { kind: 'missing-edge-target', path: objectRoot.path, target: absentTarget.path },
  ]);
  const objectEvent = { ...docsEvent, head: objectHead, headTree: objectTree };
  assert.deepEqual(classify({
    ...objectEvent, dependencyEvidence: { ...incompleteObjects, closureProven: true },
  }), fullDecision);
  assert.equal(git(['hash-object', '-w', '--stdin'], absentBlobBytes).trim(), absentBlob);
  const completeObjects = readDependencyEvidence(objectEvidenceInput);
  assert.equal(completeObjects.inventoryValid, true);
  assert.deepEqual(completeObjects.nodes, objectRecords);
  assert.deepEqual(classify({ ...objectEvent, dependencyEvidence: { ...completeObjects, closureProven: true } }),
    { ...fullDecision, sourceOnlyCandidate: true });
  console.log('Adapter-to-classifier object regression: matched tree path reports absent blob until bytes are supplied');
  const sharedBlobRecords = [absentTarget, { ...absentTarget, path: 'second-blob-path.txt' }];
  const sharedBlobRoot = { ...objectRoot, edges: sharedBlobRecords.map(({ path }) => path) };
  const sharedTreeRecords = [sharedBlobRoot, ...sharedBlobRecords];
  const sharedBlobTree = git(['mktree'], sharedTreeRecords.map(
    ({ mode, blob, path }) => mode + ' blob ' + blob + '\t' + path + '\n',
  ).join('')).trim();
  const sharedBlobHead = git(['commit-tree', sharedBlobTree, '-p', objectHead], 'shared dependency blob\n').trim();
  const sharedBlobInput = {
    ...objectEvidenceInput, commit: sharedBlobHead, tree: sharedBlobTree, records: sharedTreeRecords,
  };
  // Keep commit and tree lookups native while substituting only the batch response.
  const batchShimDir = mkdtempSync(join(oracleDir, 'batch-shim-'));
  const batchShim = join(batchShimDir, 'git');
  const nativePath = process.env.PATH;
  const batchInputPath = join(oracleDir, 'batch-stdin');
  const firstRow = objectRoot.blob + ' blob';
  const secondRow = absentTarget.blob + ' blob';
  const expectedBatchIssues = [
    ...objectRecords.map(({ path, blob }) => ({ kind: 'missing-or-unreadable-object', path, object: blob })),
    { kind: 'missing-root', path: objectRoot.path },
  ];
  const mixedPins = [
    objectRoot,
    { ...absentTarget, mode: absentTarget.mode === '100644' ? '100755' : '100644' },
  ];
  const mixedIssues = [
    { kind: 'path-pin-mismatch', path: absentTarget.path },
    { kind: 'missing-edge-target', path: objectRoot.path, target: absentTarget.path },
  ];
  const bothIds = [objectRoot.blob, absentTarget.blob];
  try {
    for (const [label, rows, exitStatus, expectedNodes, expectedIssues, input = objectEvidenceInput, expectedIds = bothIds] of [
      ['complete', [firstRow, secondRow], 0, objectRecords, []],
      ['truncated', [firstRow], 0, [], expectedBatchIssues],
      ['mismatched last ID', [firstRow, firstRow], 0, [], expectedBatchIssues],
      ['reversed IDs', [secondRow, firstRow], 0, [], expectedBatchIssues],
      ['extra row', [firstRow, secondRow, secondRow], 0, [], expectedBatchIssues],
      ['complete output with failed exit', [firstRow, secondRow], 23, [], expectedBatchIssues],
      ['mixed tree pins', [firstRow], 0, [objectRoot], mixedIssues, { ...objectEvidenceInput, records: mixedPins }, [objectRoot.blob]],
      ['shared blob', [firstRow, secondRow], 0, sharedTreeRecords, [], sharedBlobInput],
    ]) {
      writeFileSync(batchShim, [
        '#!/bin/sh',
        'if [ "$1" = --no-replace-objects ] && [ "$2" = cat-file ] &&',
        '   [ "$3" = "--batch-check=%(objectname) %(objecttype)" ]; then',
        '  cat >batch-stdin',
        "  printf '%s\\n' " + rows.map(row => "'" + row + "'").join(' '),
        '  exit ' + exitStatus,
        'else',
        '  PATH=${PATH#*:} exec git "$@"',
        'fi',
        '',
      ].join('\n'), { mode: 0o700 });
      process.env.PATH = batchShimDir + ':' + nativePath;
      rmSync(batchInputPath, { force: true });
      const batchEvidence = readDependencyEvidence(input);
      assert.equal(readFileSync(batchInputPath, 'utf8'), expectedIds.join('\n') + '\n', label);
      assert.equal(batchEvidence.inventoryValid, expectedIssues.length === 0, label);
      assert.deepEqual(batchEvidence.nodes, expectedNodes, label);
      assert.deepEqual(batchEvidence.issues, expectedIssues, label);
      assert.equal(batchEvidence.closureProven, false, label);
      assert.equal(batchEvidence.bypassAuthorized, false, label);
      assert.equal(batchEvidence.recommendation, 'full', label);
      const batchEvent = { ...objectEvent, head: input.commit, headTree: input.tree };
      assert.deepEqual(classify({ ...batchEvent, dependencyEvidence: batchEvidence }), fullDecision, label);
      // Exercise the inventory gate independently of the research adapter's closure flag.
      const claimedEvidence = { ...batchEvidence, closureProven: true };
      assert.deepEqual(classify({
        ...batchEvent, dependencyEvidence: claimedEvidence,
      }), expectedIssues.length === 0 ? { ...fullDecision, sourceOnlyCandidate: true } : fullDecision, label);
      if (expectedIssues.length === 0) {
        const otherTree = input.tree === objectTree ? sharedBlobTree : objectTree;
        assert.notEqual(otherTree, input.tree);
        assert.deepEqual(classify({
          ...batchEvent, headTree: otherTree, dependencyEvidence: claimedEvidence,
        }), fullDecision, label + ': mismatched event tree');
        const sameTreeHead = git(
          ['commit-tree', input.tree, '-p', input.commit], 'same-tree event head\n',
        ).trim();
        assert.notEqual(sameTreeHead, input.commit);
        assert.equal(git(['rev-parse', sameTreeHead + '^{tree}']).trim(), input.tree);
        assert.deepEqual(classify({
          ...batchEvent, head: sameTreeHead, dependencyEvidence: claimedEvidence,
        }), fullDecision, label + ': mismatched event commit with identical tree');
      }
    }
  } finally {
    process.env.PATH = nativePath;
  }
  console.log('Git batch response: complete control passed; truncated, mismatched, reversed, extra-row and failed responses rejected every row');
  console.log('Classifier batch evidence: 2 matching controls, 2 mismatched event trees, 2 mismatched commits with identical trees and 6 invalid inventories passed');
  console.log('Git batch input: a mixed request submitted only the object with a matching tree pin');
  console.log('Git batch input: two verified paths sharing a blob submitted its object ID once');
  // Build a malformed tree only inside the temporary Git oracle.
  // Its regular-file mode advertises a blob, but the object is a commit.
  const typeMismatchTarget = { ...absentTarget, blob: objectHead };
  const typeMismatchRecords = [objectRoot, typeMismatchTarget];
  const malformedTreeBytes = Buffer.concat(typeMismatchRecords
    .sort((left, right) => Buffer.compare(Buffer.from(left.path), Buffer.from(right.path)))
    .flatMap(({ mode, path, blob }) => [Buffer.from(mode + ' ' + path + '\0'), Buffer.from(blob, 'hex')]));
  const malformedTree = git(['hash-object', '-w', '--literally', '-t', 'tree', '--stdin'], malformedTreeBytes).trim();
  const malformedHead = git(['commit-tree', malformedTree, '-p', objectHead], 'malformed object type fixture\n').trim();
  assert.ok(git(['ls-tree', malformedTree, '--', typeMismatchTarget.path])
    .includes('100644 blob ' + objectHead + '\t' + typeMismatchTarget.path));
  const typeMismatchEvidence = readDependencyEvidence({
    ...objectEvidenceInput, commit: malformedHead, tree: malformedTree, records: typeMismatchRecords,
  });
  assert.equal(typeMismatchEvidence.inventoryValid, false);
  assert.deepEqual(typeMismatchEvidence.issues, [
    { kind: 'object-type-mismatch', path: typeMismatchTarget.path, object: objectHead, type: 'commit' },
    { kind: 'missing-edge-target', path: objectRoot.path, target: typeMismatchTarget.path },
  ]);
  assert.deepEqual(classify({
    ...objectEvent, head: malformedHead, headTree: malformedTree,
    dependencyEvidence: { ...typeMismatchEvidence, closureProven: true },
  }), fullDecision);
  console.log('Adapter-to-classifier type regression: file-mode tree entry cannot certify a commit as a blob');
  for (const duplicateBlob of [absentTarget.blob, rootRecord.blob]) {
    const duplicateEntries = [absentTarget, { ...absentTarget, blob: duplicateBlob }, objectRoot];
    const duplicateBytes = Buffer.concat(duplicateEntries.flatMap(
      ({ mode, path, blob }) => [Buffer.from(mode + ' ' + path + '\0'), Buffer.from(blob, 'hex')],
    ));
    const duplicateTree = git(['hash-object', '-w', '--literally', '-t', 'tree', '--stdin'], duplicateBytes).trim();
    const duplicateHead = git(['commit-tree', duplicateTree, '-p', objectHead], 'duplicate path fixture\n').trim();
    const duplicateEvidence = readDependencyEvidence({
      ...objectEvidenceInput, commit: duplicateHead, tree: duplicateTree,
    });
    assert.deepEqual(duplicateEvidence, {
      inventoryValid: false, issues: [{ kind: 'ambiguous-tree-path', path: absentTarget.path }],
      nodes: [], closureProven: false, bypassAuthorized: false, recommendation: 'full',
    });
  }
  console.log('Git dependency evidence: identical and conflicting duplicate tree paths rejected');

  // Include both empty and nonempty subtrees. A leaf-only inventory can
  // miss the directory entry and accept the competing regular-file pin.
  const emptySubtree = git(['mktree'], '').trim();
  for (const subtree of [emptySubtree, objectTree]) {
    const collisionBytes = Buffer.concat([
      Buffer.from(absentTarget.mode + ' ' + absentTarget.path + '\0'),
      Buffer.from(absentTarget.blob, 'hex'),
      Buffer.from('40000 ' + absentTarget.path + '\0'),
      Buffer.from(subtree, 'hex'),
    ]);
    const collisionTree = git(['hash-object', '-w', '--literally', '-t', 'tree', '--stdin'], collisionBytes).trim();
    const collisionHead = git(['commit-tree', collisionTree, '-p', objectHead], 'file and directory collision\n').trim();
    const collisionEvidence = readDependencyEvidence({
      ...objectEvidenceInput, commit: collisionHead, tree: collisionTree,
      roots: [absentTarget.path], records: [absentTarget],
    });
    assert.deepEqual(collisionEvidence, {
      inventoryValid: false, issues: [{ kind: 'ambiguous-tree-path', path: absentTarget.path }],
      nodes: [], closureProven: false, bypassAuthorized: false, recommendation: 'full',
    });
  }
  console.log('Git dependency evidence: empty and nonempty file-directory collisions rejected');
  // Replacement refs exist only in the temporary oracle repository.
  git(['replace', head, changedHead]);
  try {
    assert.equal(git(['rev-parse', head + '^{tree}']).trim(), changedTree);
    assert.deepEqual(readDependencyEvidence(evidence), positive);
    const replacementEvidence = readDependencyEvidence({
      ...evidence, tree: changedTree, records: [rootRecord, { ...changedRecord, blob: changedBlob }],
    });
    assert.deepEqual(replacementEvidence, {
      inventoryValid: false, issues: [{ kind: 'tree-mismatch' }],
      nodes: [], closureProven: false, bypassAuthorized: false, recommendation: 'full',
    });
  } finally {
    git(['replace', '-d', head]);
  }
  console.log('Git dependency evidence: pinned commit ignores replacement refs');
  for (const [mode, type, object] of [
    ['120000', 'blob', absentTarget.blob],
    ['160000', 'commit', objectHead],
  ]) {
    const modeTree = git(['mktree'], mode + ' ' + type + ' ' + object + '\t' + absentTarget.path + '\n').trim();
    const modeHead = git(['commit-tree', modeTree, '-p', objectHead], 'unsupported dependency mode\n').trim();
    for (const [claimedMode, kind] of [[mode, 'ambiguous-input'], ['100644', 'path-pin-mismatch']]) {
      const modeEvidence = readDependencyEvidence({
        ...objectEvidenceInput, commit: modeHead, tree: modeTree,
        roots: [absentTarget.path], records: [{ ...absentTarget, mode: claimedMode, blob: object }],
      });
      assert.equal(modeEvidence.inventoryValid, false);
      assert.deepEqual(modeEvidence.nodes, []);
      assert.deepEqual(modeEvidence.issues.map(issue => issue.kind), [kind, 'missing-root']);
      assert.equal(modeEvidence.recommendation, 'full');
      assert.equal(modeEvidence.bypassAuthorized, false);
    }
  }
  console.log('Git dependency evidence: symlink and gitlink pins rejected under actual and claimed regular-file modes');
  // Both trees use the same blob and path, differing only in executable mode.
  for (const [actualMode, staleMode] of [['100755', '100644'], ['100644', '100755']]) {
    const modeRecord = { ...absentTarget, mode: actualMode };
    const modeTree = git(['mktree'], actualMode + ' blob ' + modeRecord.blob + '\t' + modeRecord.path + '\n').trim();
    const modeHead = git(['commit-tree', modeTree, '-p', objectHead], 'regular dependency mode\n').trim();
    const modeInput = {
      ...objectEvidenceInput, commit: modeHead, tree: modeTree,
      roots: [modeRecord.path], records: [modeRecord],
    };
    const matchedMode = readDependencyEvidence(modeInput);
    assert.equal(matchedMode.inventoryValid, true);
    assert.deepEqual(matchedMode.nodes, [modeRecord]);
    const mismatchedMode = readDependencyEvidence({
      ...modeInput, records: [{ ...modeRecord, mode: staleMode }],
    });
    assert.deepEqual(mismatchedMode.issues, [
      { kind: 'path-pin-mismatch', path: modeRecord.path },
      { kind: 'missing-root', path: modeRecord.path },
    ]);
    for (const outcome of [matchedMode, mismatchedMode]) {
      assert.equal(outcome.recommendation, 'full');
      assert.equal(outcome.bypassAuthorized, false);
    }
  }
  console.log('Git dependency evidence: executable and non-executable file modes must match exactly');
  const rejectedPins = sharedTreeRecords.map(record => ({
    ...record,
    mode: record.mode === '100644' ? '100755' : '100644',
  }));
  const previousGitTrace = process.env.GIT_TRACE;
  const evidenceByBatchCount = [];
  try {
    for (const [batchCount, records] of [[0, rejectedPins], [1, sharedTreeRecords]]) {
      const tracePath = join(oracleDir, 'shared-blob-' + batchCount + '.trace');
      process.env.GIT_TRACE = tracePath;
      const evidence = readDependencyEvidence({ ...sharedBlobInput, records });
      const commands = readFileSync(tracePath, 'utf8').split('\n');
      assert.ok(commands.some(line => line.includes('built-in: git ls-tree')));
      const batches = commands.filter(line => line.includes('cat-file') && line.includes('--batch-check'));
      assert.equal(batches.length, batchCount);
      evidenceByBatchCount.push(evidence);
    }
  } finally {
    if (previousGitTrace === undefined) delete process.env.GIT_TRACE;
    else process.env.GIT_TRACE = previousGitTrace;
  }
  const [rejectedPinEvidence, sharedBlobEvidence] = evidenceByBatchCount;
  assert.equal(rejectedPinEvidence.inventoryValid, false);
  assert.deepEqual(rejectedPinEvidence.nodes, []);
  assert.deepEqual(rejectedPinEvidence.issues, [
    ...rejectedPins.map(({ path }) => ({ kind: 'path-pin-mismatch', path })),
    { kind: 'missing-root', path: sharedBlobRoot.path },
  ]);
  assert.equal(rejectedPinEvidence.recommendation, 'full');
  assert.equal(rejectedPinEvidence.bypassAuthorized, false);
  console.log('Git dependency evidence: no matching tree pins required zero batch lookups');
  console.log('Git dependency evidence: two paths sharing a blob validate in one batch');
  assert.equal(sharedBlobEvidence.inventoryValid, true);
  assert.deepEqual(sharedBlobEvidence.nodes, sharedTreeRecords);
  for (const { path } of sharedBlobRecords) {
    const omittedPath = readDependencyEvidence({
      ...sharedBlobInput, records: sharedTreeRecords.filter(record => record.path !== path),
    });
    assert.equal(omittedPath.inventoryValid, false);
    assert.deepEqual(omittedPath.issues, [
      { kind: 'missing-edge-target', path: sharedBlobRoot.path, target: path },
    ]);
    assert.equal(omittedPath.recommendation, 'full');
    assert.equal(omittedPath.bypassAuthorized, false);
  }
  console.log('Git dependency evidence: identical blobs at distinct paths require distinct records');
  const [connectedRecord, isolatedRecord] = sharedBlobRecords;
  const disconnectedRecords = [
    { ...sharedBlobRoot, edges: [connectedRecord.path] }, connectedRecord, isolatedRecord,
  ];
  const disconnectedInput = { ...sharedBlobInput, records: disconnectedRecords };
  const disconnectedEvidence = readDependencyEvidence(disconnectedInput);
  assert.equal(disconnectedEvidence.inventoryValid, false);
  assert.deepEqual(disconnectedEvidence.issues, [{ kind: 'unreachable-record', path: isolatedRecord.path }]);
  assert.equal(disconnectedEvidence.recommendation, 'full');
  assert.equal(disconnectedEvidence.bypassAuthorized, false);
  const multipleRootEvidence = readDependencyEvidence({
    ...disconnectedInput, roots: [sharedBlobRoot.path, isolatedRecord.path],
  });
  assert.equal(multipleRootEvidence.inventoryValid, true);
  assert.deepEqual(multipleRootEvidence.issues, []);
  console.log('Git dependency evidence: disconnected records rejected unless reachable from a declared root');
  const cycleRecords = [
    { ...connectedRecord, edges: [isolatedRecord.path] },
    { ...isolatedRecord, edges: [connectedRecord.path] },
  ];
  for (const reachable of [true, false]) {
    const root = { ...sharedBlobRoot, edges: reachable ? [connectedRecord.path] : [] };
    const records = [root, ...cycleRecords];
    const outcome = readDependencyEvidence({ ...sharedBlobInput, records });
    assert.deepEqual(outcome.nodes, records);
    assert.equal(outcome.inventoryValid, reachable);
    assert.deepEqual(outcome.issues, reachable ? [] : cycleRecords.map(({ path }) => ({
      kind: 'unreachable-record', path,
    })));
    assert.equal(outcome.closureProven, false);
    assert.equal(outcome.recommendation, 'full');
    assert.equal(outcome.bypassAuthorized, false);
  }
  console.log('Git dependency evidence: reachable cycle accepted and disconnected cycle rejected');
  const sparseInputs = [
    { ...sharedBlobInput, roots: Array(1) },
    { ...sharedBlobInput, records: Array(1) },
    { ...sharedBlobInput, records: [{ ...sharedBlobRoot, edges: Array(1) }, ...sharedBlobRecords] },
    { ...sharedBlobInput, records: [{ ...sharedBlobRoot, unresolved: Array(1) }, ...sharedBlobRecords] },
  ];
  for (const input of sparseInputs) {
    const outcome = readDependencyEvidence(input);
    assert.equal(outcome.inventoryValid, false);
    assert.deepEqual(outcome.issues[0], { kind: 'ambiguous-input' });
    assert.equal(outcome.recommendation, 'full');
    assert.equal(outcome.bypassAuthorized, false);
  }
  console.log('Git dependency evidence: sparse roots, records, edges and unresolved lists rejected');
  const arrayEntryCases = [
    [sharedBlobInput.roots, value => ({ ...sharedBlobInput, roots: value })],
    [sharedTreeRecords, value => ({ ...sharedBlobInput, records: value })],
    [sharedBlobRoot.edges, value => ({
      ...sharedBlobInput, records: [{ ...sharedBlobRoot, edges: value }, ...sharedBlobRecords],
    })],
    [['synthetic unresolved import'], value => ({
      ...sharedBlobInput, records: [{ ...sharedBlobRoot, unresolved: value }, ...sharedBlobRecords],
    })],
  ];
  let dependencyEntryReads = 0;
  for (const [entries, withEntries] of arrayEntryCases) {
    const inherited = [...entries];
    delete inherited[0];
    const prototype = Object.create(Array.prototype, { 0: { value: entries[0] } });
    Object.setPrototypeOf(inherited, prototype);
    const accessor = [...entries];
    Object.defineProperty(accessor, 0, {
      get() {
        dependencyEntryReads++;
        return entries[0];
      },
    });
    for (const value of [inherited, accessor]) {
      const outcome = readDependencyEvidence(withEntries(value));
      assert.equal(outcome.inventoryValid, false);
      assert.deepEqual(outcome.issues[0], { kind: 'ambiguous-input' });
      assert.equal(outcome.recommendation, 'full');
      assert.equal(outcome.bypassAuthorized, false);
    }
  }
  assert.equal(dependencyEntryReads, 0);
  console.log('Git dependency evidence: eight inherited and accessor array entries rejected without getter calls');
  const unexpectedProxyRead = () => assert.fail('Dependency array proxy trap was invoked');
  for (const [entries, withEntries] of arrayEntryCases) {
    const { proxy, revoke } = Proxy.revocable(entries, {});
    revoke();
    for (const value of [new Proxy(entries, {
      get: unexpectedProxyRead, getOwnPropertyDescriptor: unexpectedProxyRead,
    }), proxy]) {
      const outcome = readDependencyEvidence(withEntries(value));
      assert.equal(outcome.inventoryValid, false);
      assert.deepEqual(outcome.issues[0], { kind: 'ambiguous-input' });
      assert.equal(outcome.recommendation, 'full');
      assert.equal(outcome.bypassAuthorized, false);
    }
  }
  console.log('Git dependency evidence: eight active and revoked array proxies rejected without trap calls');
  for (const [entries, withEntries] of arrayEntryCases) {
    const customArray = [...entries];
    for (const property of [Symbol.iterator, 'every']) {
      Object.defineProperty(customArray, property, {
        get() { assert.fail('Dependency adapter consulted a caller-supplied array method'); },
      });
    }
    assert.deepEqual(readDependencyEvidence(withEntries(customArray)),
      readDependencyEvidence(withEntries(entries)));
  }
  console.log('Git dependency evidence: four custom array methods fixtures use only validated indices');
  for (const field of Object.keys(sharedBlobRoot)) {
    const record = { ...sharedBlobRoot };
    Object.defineProperty(record, field, {
      get() { assert.fail('Dependency record getter invoked: ' + field); },
    });
    const outcome = readDependencyEvidence({
      ...sharedBlobInput, records: [record, ...sharedBlobRecords],
    });
    assert.equal(outcome.inventoryValid, false);
    assert.deepEqual(outcome.issues[0], { kind: 'ambiguous-input' }, field);
    assert.equal(outcome.recommendation, 'full');
    assert.equal(outcome.bypassAuthorized, false);
  }
  console.log('Git dependency evidence: eight record field accessors rejected without invoking getters');
  const unexpectedEnvelopeRead = () => assert.fail('Dependency evidence envelope getter or proxy trap invoked');
  const envelopeAccessors = Object.keys(sharedBlobInput).map(field =>
    Object.defineProperty({ ...sharedBlobInput }, field, { get: unexpectedEnvelopeRead }));
  const revokedEnvelope = Proxy.revocable(sharedBlobInput, {});
  revokedEnvelope.revoke();
  for (const input of [
    ...envelopeAccessors, Object.create(sharedBlobInput), null, undefined,
    new Proxy(sharedBlobInput, { get: unexpectedEnvelopeRead, getOwnPropertyDescriptor: unexpectedEnvelopeRead }),
    revokedEnvelope.proxy,
  ]) {
    assert.deepEqual(readDependencyEvidence(input), {
      inventoryValid: false, issues: [{ kind: 'ambiguous-input' }],
      nodes: [], closureProven: false, bypassAuthorized: false, recommendation: 'full',
    });
  }
  assert.deepEqual(readDependencyEvidence(Object.assign(Object.create(null), sharedBlobInput)), sharedBlobEvidence);
  console.log('Git dependency evidence: ten malformed envelopes rejected without getters or traps');













  git(['read-tree', tree]);
  console.log('Adapter-to-classifier tree regression: identical reviewed blobs do not rebind prior evidence');


  const cases = [
    [{ ...evidence, commit: '0'.repeat(40) }, 'missing-or-unreadable-object'],
    [{ ...evidence, tree: '0'.repeat(40) }, 'tree-mismatch'],
    [{ ...evidence, records: records.slice(0, 1) }, 'missing-edge-target'],
    [{ ...evidence, roots: ['absent.js'] }, 'missing-root'],
    [{ ...evidence, records: [...records, records[0]] }, 'ambiguous-input'],
    [{ ...evidence, records: [{ ...records[0], blob: records[1].blob }, records[1]] }, 'path-pin-mismatch'],
    [{ ...evidence, records: [{ ...records[0], reviewed: false }, records[1]] }, 'incomplete-review'],
    [{ ...evidence, records: [{ ...records[0], unresolved: ['pkg'] }, records[1]] }, 'unresolved-import'],
    [{ ...evidence, records: [{ ...records[0], dynamicUnknown: true }, records[1]] }, 'dynamic-edge'],
    [{ ...evidence, records: [{ ...records[0], generatedUnknown: true }, records[1]] }, 'generated-dependency'],
  ];
  for (const [input, kind] of cases) {
    const result = readDependencyEvidence(input);
    assert.equal(result.inventoryValid, false);
    assert.ok(result.issues.some(issue => issue.kind === kind), kind);
    const revisionValidated = input.commit === head && input.tree === tree;
    assert.equal(Object.hasOwn(result, 'commit'), revisionValidated, kind);
    assert.equal(Object.hasOwn(result, 'tree'), revisionValidated, kind);
    if (revisionValidated) {
      assert.equal(result.commit, head, kind);
      assert.equal(result.tree, tree, kind);
    }

    assert.equal(result.recommendation, 'full');
    assert.equal(result.closureProven, false);
    assert.equal(result.bypassAuthorized, false);
  }
  assert.equal(positive.recommendation, 'full');
  assert.equal(positive.closureProven, false);
  assert.equal(positive.bypassAuthorized, false);
  console.log('Repository-tree dependency adapter: 1 positive and 10 negative cases passed');
  const [modeInput, ...otherInputs] = entries;
  const executableInputs = [{ ...modeInput, mode: '100755' }, ...otherInputs];
  git(['update-index', '--index-info'], '100755 ' + modeInput.blob + '\t' + modeInput.path + '\n');
  const executableTree = git(['write-tree']).trim();
  assert.notEqual(executableTree, tree);
  const modeDelta = git(['diff-tree', '-r', '--raw', '--no-abbrev', '--no-renames', tree, executableTree]);
  assert.equal(modeDelta.trimEnd(),
    ':100644 100755 ' + modeInput.blob + ' ' + modeInput.blob + ' M\t' + modeInput.path);
  assert.equal(nativeTreeOid(executableInputs), executableTree);
  assert.deepEqual(deriveTreeDelta(entries, executableInputs, {
    baseTreeOid: tree, headTreeOid: executableTree, baseTruncated: false, headTruncated: false,
  }), [{ path: modeInput.path, status: 'modified' }]);
  console.log('Native Git mode oracle: reconstructed tree and same-blob modified delta agree');
  const symlinkInputs = [{ ...modeInput, mode: '120000' }, ...otherInputs];
  git(['update-index', '--index-info'], '120000 ' + modeInput.blob + '\t' + modeInput.path + '\n');
  const symlinkTree = git(['write-tree']).trim();
  assert.equal(git(['diff-tree', '-r', '--raw', '--no-abbrev', '--no-renames', executableTree, symlinkTree]).trimEnd(),
    ':100755 120000 ' + modeInput.blob + ' ' + modeInput.blob + ' T\t' + modeInput.path);
  git(['read-tree', tree]);
  const gitlinkPath = 'fixture-submodule';
  git(['update-index', '--index-info'], '160000 ' + head + '\t' + gitlinkPath + '\n');
  const gitlinkTree = git(['write-tree']).trim();
  assert.equal(git(['ls-tree', gitlinkTree, '--', gitlinkPath]).trimEnd(),
    '160000 commit ' + head + '\t' + gitlinkPath);
  assert.equal(git(['diff-tree', '-r', '--name-status', '--no-renames', tree, gitlinkTree]).trimEnd(),
    'A\t' + gitlinkPath);
  const gitlinkInputs = [...entries, { path: gitlinkPath, mode: '160000', blob: head }];
  for (const [kind, regularInputs, unsupportedInputs, regularTree, unsupportedTree] of [
    ['symlink', executableInputs, symlinkInputs, executableTree, symlinkTree],
    ['gitlink', entries, gitlinkInputs, tree, gitlinkTree],
  ]) {
    assert.equal(nativeTreeOid(unsupportedInputs), null, kind + ' tree reconstruction');
    assert.equal(deriveTreeDelta(regularInputs, unsupportedInputs, {
      baseTreeOid: regularTree, headTreeOid: unsupportedTree, baseTruncated: false, headTruncated: false,
    }), null, kind + ' in head tree');
    assert.equal(deriveTreeDelta(unsupportedInputs, regularInputs, {
      baseTreeOid: unsupportedTree, headTreeOid: regularTree, baseTruncated: false, headTruncated: false,
    }), null, kind + ' in base tree');
    console.log('Native Git ' + kind + ' oracle: research delta unresolved in both directions');
  }
  git(['update-index', '--index-info'], '160000 ' + base + '\t' + gitlinkPath + '\n');
  const retargetedTree = git(['write-tree']).trim();
  const retargetedInputs = [...entries, { path: gitlinkPath, mode: '160000', blob: base }];
  assert.notEqual(head, base);
  assert.equal(git(['diff-tree', '-r', '--raw', '--no-abbrev', '--no-renames', gitlinkTree, retargetedTree]).trimEnd(),
    ':160000 160000 ' + head + ' ' + base + ' M\t' + gitlinkPath);
  assert.equal(nativeTreeOid(retargetedInputs), null);
  assert.equal(deriveTreeDelta(gitlinkInputs, retargetedInputs, {
    baseTreeOid: gitlinkTree, headTreeOid: retargetedTree, baseTruncated: false, headTruncated: false,
  }), null);
  console.log('Native Git gitlink target update: same-path, same-mode modification leaves research delta unresolved');
  console.log('Native Git oracle assertions passed');
} finally { rmSync(oracleDir,{recursive:true,force:true}); }

 // Real repository custody oracle: use Git's local object database, not source copies.
 // The pinned historical commit must be present; shallow CI may explicitly skip
 // this optional comparison, which never establishes dependency closure.
const custodyCommit='f3be2e3c71d2642ba054361c6a6461a90cbf156f';
const custodyTree='c850a1b7b63bcdcfc7143a5a88829e9419a4647a';
const custodyFileCount=2392;
const custodyGit=(args)=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:8*1024*1024});
function verifyPinnedRepositoryTree() {
  let actual;
  try { actual=custodyGit(['rev-parse','--verify',custodyCommit+'^{tree}']).trim(); }
  catch { console.log('Pinned repository tree comparison unavailable: historical object not present'); return false; }
  assert.equal(actual,custodyTree);
  const rows=custodyGit(['ls-tree','-r','-z',custodyCommit]).split('\0').filter(Boolean);
  const entries=rows.map(row=>{
    const tab=row.indexOf('\t');
    assert.ok(tab>0);
    const [mode,type,blob]=row.slice(0,tab).split(' ');
    assert.equal(type,'blob');
    return {mode,blob,path:row.slice(tab+1)};
  });
  assert.equal(entries.length,custodyFileCount);
  assert.equal(nativeTreeOid(entries),custodyTree);
  assert.notEqual(nativeTreeOid(entries.slice(1)),custodyTree);
  console.log('Pinned repository tree comparison passed:',entries.length,'files');
  return true;
}
verifyPinnedRepositoryTree();

 // Real historical delta oracle: pinned own-branch commits, no event authorization.
const historicalWorkflowDiff = (() => {
 const baseId='05580aa8e6efcb075e56489000d6375a0d9932e9';
 const headId='c19f7bd63dd8b05abbca2d0cedb156c6210bb719';
 const expected={baseTreeOid:'749d079dc7bd1a5ec87e960b0da3f901c8b8a859',headTreeOid:'2dab87d376f2536cfb79fdeb666d42cc9e2f642c',baseTruncated:false,headTruncated:false};
 const readInventory=id=>custodyGit(['ls-tree','-r','-z',id]).split('\0').filter(Boolean).map(row=>{
   const tab=row.indexOf('\t');
   assert.ok(tab>0);
   const [mode,type,blob]=row.slice(0,tab).split(' ');
   assert.equal(type,'blob');
   return {mode,blob,path:row.slice(tab+1)};
 });
 const a=readInventory(baseId), b=readInventory(headId);
 assert.equal(boundCommitTree(custodyGit(['cat-file','commit',baseId]),baseId),expected.baseTreeOid);
 assert.equal(boundCommitTree(custodyGit(['cat-file','commit',headId]),headId),expected.headTreeOid);
 const delta=deriveTreeDelta(a,b,expected);
 const expectedDelta=[{path:'.github/workflows/validate-c34-ci-efficiency-independent.yml',status:'modified'}];
 assert.deepEqual(delta,expectedDelta);
 assert.equal(custodyGit(['diff','--no-renames','--name-status',baseId,headId]).trim(),'M\t'+expectedDelta[0].path);
 assert.equal(deriveTreeDelta(a.slice(1),b,expected),null);
 assert.equal(deriveTreeDelta(a,b.slice(1),expected),null);
 console.log('Pinned historical delta oracle passed: one independent workflow modification');
 return { head: headId, tree: expected.headTreeOid, changes: delta };
})();

 // Historical census delta: pinned metadata, not proof of dependency closure.
const historicalCensusDiff = (() => {
 const baseId='dbb453a9d1eb3e04c113caa9d95414e2f7035428', headId='881b9fb08e7cad2ef49dde32014346882dcdaa86';
 const expected={baseTreeOid:'bb3de7df4e7f46e210751690b5bbb807c86247a2',headTreeOid:'45f62013cb9cd49dbba9381f29c7320b446baa34',baseTruncated:false,headTruncated:false};
 const read=id=>custodyGit(['ls-tree','-r','-z',id]).split('\0').filter(Boolean).map(row=>{
   const tab=row.indexOf('\t');
   assert.ok(tab>0);
   const [mode,type,blob]=row.slice(0,tab).split(' ');
   assert.equal(type,'blob');
   return {mode,blob,path:row.slice(tab+1)};
 });
 const a=read(baseId), b=read(headId);
 assert.equal(boundCommitTree(custodyGit(['cat-file','commit',baseId]),baseId),expected.baseTreeOid);
 assert.equal(boundCommitTree(custodyGit(['cat-file','commit',headId]),headId),expected.headTreeOid);
 const diff=deriveTreeDelta(a,b,expected);
 assert.deepEqual(diff,[{path:census,status:'modified'}]);
 assert.equal(custodyGit(['diff','--no-renames','--name-status',baseId,headId]).trim(),'M\t'+census);
 assert.equal(deriveTreeDelta(a.slice(1),b,expected),null);
 assert.equal(deriveTreeDelta(a,b.slice(1),expected),null);
 const changed=b.map(e=>e.path==='package.json'?{...e,blob:sha('synthetic changed dependency')}:e);
 assert.notEqual(nativeTreeOid(changed),expected.headTreeOid);
 assert.equal(deriveTreeDelta(a,changed,expected),null);
 // A verified delta is insufficient: no reviewed runtime graph is available.
 const unresolved={...fixture,checkout:headId,diffCheckout:headId,diff,tree:b,nodes:[],roots:['.github/workflows/validate-c34-joint-local-auth.yml']};
 const result=verifyManifest(unresolved);
 assert.equal(result.candidate,false);
 assert.equal(result.closureProven,false);
 assert.equal(result.bypassAuthorized,false);
 assert.equal(result.recommendation,'full');
 console.log('Pinned historical census delta verified; dependency closure unresolved');
 const truncatedChanges = deriveTreeDelta(a, b.slice(1), { ...expected, headTruncated: true });
 assert.equal(truncatedChanges, null);
 const headWithoutScanner = b.filter(({ path }) => path !== census);
 assert.equal(headWithoutScanner.length, b.length - 1);
 const omittedChanges = deriveTreeDelta(a, headWithoutScanner, expected);
 assert.equal(omittedChanges, null);
 // Use a synthetic base to isolate a byte-input change against the real pinned head.
 const inputPath = 'utils/applyVariants.js';
 const syntheticBase = b.map(entry => entry.path === inputPath
   ? { ...entry, blob: sha('synthetic previous scanner input') }
   : entry);
 const syntheticBaseTree = nativeTreeOid(syntheticBase);
 assert.notEqual(syntheticBaseTree, expected.headTreeOid);
 const inputChanges = deriveTreeDelta(syntheticBase, b, { ...expected, baseTreeOid: syntheticBaseTree });
 assert.deepEqual(inputChanges, [{ path: inputPath, status: 'modified' }]);
 const baseWithoutInput = b.filter(({ path }) => path !== inputPath);
 assert.equal(baseWithoutInput.length, b.length - 1);
 const addedInputChanges = deriveTreeDelta(baseWithoutInput, b, {
   ...expected, baseTreeOid: nativeTreeOid(baseWithoutInput),
 });
 assert.deepEqual(addedInputChanges, [{ path: inputPath, status: 'added' }]);
 const removedPath = 'utils/c34/syntheticFormerScannerInput.mjs';
 assert.ok(!b.some(({ path }) => path === removedPath));
 const baseWithRemovedInput = [...b, {
   path: removedPath, mode: '100644', blob: sha('synthetic former scanner input'),
 }];
 const removedInputChanges = deriveTreeDelta(baseWithRemovedInput, b, {
   ...expected, baseTreeOid: nativeTreeOid(baseWithRemovedInput),
 });
 assert.deepEqual(removedInputChanges, [{ path: removedPath, status: 'removed' }]);
 const baseBeforeRename = b.map(entry => entry.path === inputPath
   ? { ...entry, path: removedPath }
   : entry);
 const renameChanges = deriveTreeDelta(baseBeforeRename, b, {
   ...expected, baseTreeOid: nativeTreeOid(baseBeforeRename),
 });
 assert.deepEqual(renameChanges, [
   { path: inputPath, status: 'added' },
   { path: removedPath, status: 'removed' },
 ]);
 const pinnedInput = b.find(({ path }) => path === inputPath);
 assert.equal(pinnedInput.mode, '100644');
 const executableBase = b.map(entry => entry === pinnedInput ? { ...entry, mode: '100755' } : entry);
 const executableBaseTree = nativeTreeOid(executableBase);
 assert.ok(oid(executableBaseTree));
 assert.notEqual(executableBaseTree, expected.baseTreeOid);
 const verifiedModeChanges = deriveTreeDelta(executableBase, b, { ...expected, baseTreeOid: executableBaseTree });
 assert.deepEqual(verifiedModeChanges, [{ path: inputPath, status: 'modified' }]);
 const modeOnlyChanges = deriveTreeDelta(executableBase, b, expected);
 assert.equal(modeOnlyChanges, null);
 return { head: headId, tree: expected.headTreeOid, changes: diff, truncatedChanges, omittedChanges,
   inputChanges, addedInputChanges, removedInputChanges, renameChanges, modeOnlyChanges, verifiedModeChanges };
})();

 // Signed trigger scope is not runtime dependency closure. Pin the observed
 // broad trigger pattern without copying workflow source or claiming disjointness.
function assessCensusTriggerEvidence(e) {
  const full = reason => ({reason,closureProven:false,bypassAuthorized:false,recommendation:'full'});
  if (!e || e.workflowBlob !== signedBlob || e.path !== census ||
      e.pushPattern !== 'scripts/integration/c34/**' ||
      e.prPattern !== 'scripts/integration/c34/**') return full('trigger evidence missing or drifted');
  return full('census covered by signed trigger; runtime dependency closure unresolved');
}
{
 const evidence={workflowBlob:signedBlob,path:census,pushPattern:'scripts/integration/c34/**',prPattern:'scripts/integration/c34/**'};
 assert.equal(assessCensusTriggerEvidence(evidence).reason,'census covered by signed trigger; runtime dependency closure unresolved');
 for(const e of [evidence,null,{...evidence,workflowBlob:'0'.repeat(40)},{...evidence,pushPattern:null},{...evidence,prPattern:null},{...evidence,path:'docs/example.md'}]){
   const result=assessCensusTriggerEvidence(e);
   assert.equal(result.closureProven,false);
   assert.equal(result.bypassAuthorized,false);
   assert.equal(result.recommendation,'full');
   if(e!==evidence) assert.equal(result.reason,'trigger evidence missing or drifted');
 }
 console.log('Pinned census trigger scope model passed; runtime closure unresolved');
}

 // Bounded observed source entry-point inventory. Not a complete signed graph.
const observedSourceRoots = Object.freeze([
 ['validate_source_contract.mjs','18702c6948ad90772fd680585331fdaff9d2a7a9','sources directory: parameterized readSource'],
 ['validate_joint_fixture_blobs.mjs','4371229b5e3f01410dc903ec6fc9d35b1395a832','repository-relative parameterized read'],
 ['verify_original_trigger_coverage.mjs','f1958be9701c7d261b016232a73976ba84369b0c','repository-relative parameterized read']
].map(([name,blob,input])=>Object.freeze({path:'scripts/integration/c34/'+name,blob,input})));
function observedBoundaryNodes(rows) {
 return observedSourceRoots.map(expected=>{
   const matches=rows.filter(row=>row.path===expected.path);
   const match=matches.length===1 && matches[0].blob===expected.blob;
   return {path:expected.path,blob:expected.blob,reviewed:false,edges:[],
     unresolved:[match?expected.input:'missing or drifted source identity',
       'complete runtime input inventory not established'],
     dynamicUnknown:true,generatedUnknown:true};
 });
}
{
 const rows=observedSourceRoots.map(({path,blob})=>({path,blob,mode:'100644'}));
 const nodes=observedBoundaryNodes(rows);
 assert.equal(nodes.length,3);
 for(const n of nodes) assert.ok(n.unresolved.includes('complete runtime input inventory not established'));
 for(const inventory of [rows,rows.slice(1),rows.map((r,i)=>i===0?{...r,blob:sha('drift')}:r),[...rows,rows[0]]]){
   const m={...fixture,tree:[...inventory,fixture.tree.find(t=>t.path===census)],
     roots:observedSourceRoots.map(r=>r.path),nodes:observedBoundaryNodes(inventory)};
   const result=verifyManifest(m);
   assert.equal(result.candidate,false);
   assert.equal(result.closureProven,false);
   assert.equal(result.bypassAuthorized,false);
   assert.equal(result.recommendation,'full');
 }
 assert.equal(observedBoundaryNodes(rows.slice(1))[0].unresolved[0],'missing or drifted source identity');
 assert.equal(observedBoundaryNodes([...rows,rows[0]])[0].unresolved[0],'missing or drifted source identity');
 console.log('Bounded signed source-root inventory: three unresolved entry points; full validation retained');
}


 // Explicit joint-fixture declarations, extracted from pinned validator metadata.
 // This checks inventory identity only, not runtime closure or signed acceptance.
const jointDeclaredPins = [
  {
    "path": "sql/candidates/20261104_npc_player_safe_profile_rls_v1.sql",
    "blob": "9dfe44eee49df6ead8c8ccfc7a0454a996b8bee3"
  },
  {
    "path": "sql/candidates/20261104_npc_gm_dossier_column_acl_stage2.sql",
    "blob": "afdd2849c3ae2be5929fd8c11c9b4e19f4f6a7ac"
  },
  {
    "path": "sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql",
    "blob": "01e48823ac3a46aa5880e98200e97c2595501ce7"
  },
  {
    "path": "sql/candidates/20261105_player_creation_immutable_intent_v1.sql",
    "blob": "99bceee24c1718570237e70a65fe3172f4c9fbc9"
  },
  {
    "path": "sql/candidates/20261105_inventory_character_owner_constraint_and_dml_review_v1.sql",
    "blob": "4532ddb8db642d0d0ab14646a3e87c034d4134c6"
  },
  {
    "path": "sql/candidates/20261109_player_story_complete_intent_i1c_research.sql",
    "blob": "91f5fb918bf205f2d4462e2ff0089f656601328e"
  },
  {
    "path": "scripts/fixtures/forge_creation_original_functions_pg17.sql",
    "blob": "6c64683e14ee148daf5c874a7e6e3c7ff606138c"
  },
  {
    "path": "scripts/fixtures/c33_forge_privacy_original_policy_join_pg17.sql",
    "blob": "12612c4acbe861817037e1ab5a79ddb7c40a55e9"
  },
  {
    "path": "scripts/fixtures/p1_3_npc_visible_sheet_original_functions_pg17.sql",
    "blob": "9c479d3f044268f73da3a5515d229096ce03f94a"
  },
  {
    "path": "scripts/fixtures/forge_materializer_local_auth_extension_pg17.sql",
    "blob": "dad4f97a1a9ba8a2ed99b8ba8b6ac6cdd534103e"
  },
  {
    "path": "scripts/fixtures/forge_materializer_original_functions_pg17.sql",
    "blob": "d6f5ac4f0cfd571edaa926b4168847eb85e18640"
  },
  {
    "path": "scripts/fixtures/forge_owner_constraint_original_inventory_handlers_pg17.sql",
    "blob": "aafbfea03d565dfaa1599875ab49c3c485611c51"
  },
  {
    "path": "scripts/fixtures/forge_inventory_policy_source_local_auth_pg17.sql",
    "blob": "e077a2b103fbbf1c1e5b5e437c8e877e6f619990"
  },
  {
    "path": "scripts/fixtures/forge_inventory_access_original_pg17.sql",
    "blob": "930036668d4e889b85f1c5ad0abeed79793a5c09"
  },
  {
    "path": "scripts/integration/c34/fixtures/forge_creation_replay_local_auth_pr351_pg17.sql",
    "blob": "aa701c679712475cd4f04d4e0a01fedc4616bafa"
  },
  {
    "path": "scripts/integration/c34/fixtures/original_i1c_forge_private_story_nonce_local_auth.mjs",
    "blob": "90fb3058bc1c93ef72a331bad0747920c3c1202e"
  },
  {
    "path": "scripts/fixtures/c33_forge_original_sprite_guard_local_pg17.sql",
    "blob": "d2f925129d198a443f1cea29d73ea56bff8b7a76"
  },
  {
    "path": "scripts/fixtures/c33_forge_original_mog_guard_local_pg17.sql",
    "blob": "53bd80d36e94d3ac0f97d02d16a85881bdcf6b15"
  },
  {
    "path": "scripts/fixtures/c33_forge_original_levelup_cancel_local_pg17.sql",
    "blob": "354ad33e1d86881244c48d090317e1906e3ed671"
  },
  {
    "path": "scripts/fixtures/forge_subclass_choice_original_pg17.sql",
    "blob": "2b7da3a5e4f7c926c09312efb98f61a1244b0bc6"
  },
  {
    "path": "scripts/fixtures/forge_progression_authority_original_pg17.sql",
    "blob": "3a0b6caeb6712f67af7895433df15f1439b19581"
  },
  {
    "path": "scripts/fixtures/forge_progression_authority_local_auth_extension_pg17.sql",
    "blob": "413a82dc3c1913cb5f71c28531d31e19da89e02d"
  },
  {
    "path": "scripts/fixtures/forge_feat_materializer_local_auth_extension_pg17.sql",
    "blob": "e6d574baa68dea6ad93f997941b3f062a234ff98"
  },
  {
    "path": "scripts/fixtures/forge_feat_materializer_original_pg17.sql",
    "blob": "aa60a2699796fea20213dca55c5191e2beaa24ac"
  },
  {
    "path": "scripts/fixtures/forge_feat_materializer_discriminators_original_pg17.sql",
    "blob": "b73e418b1f3b7fdbab528a9d52efe375af72e1e8"
  },
  {
    "path": "sql/candidates/20261105_forge_progression_verified_creator_seed_v1.sql",
    "blob": "ecddcd514917a4d379d14b02477dfb41dbf44f29"
  },
  {
    "path": "scripts/fixtures/forge_high_risk_original_progression_triggers_pg17.sql",
    "blob": "9da41b637b077ce5ab3f80e6308e0ca9b91fd002"
  },
  {
    "path": "scripts/fixtures/forge_nested_choices_original_pg17.sql",
    "blob": "6eb50c0d0bd63da6ffd5d20c0e2fa09b8dcbf17a"
  },
  {
    "path": "sql/20260809_67_species_replaceable_cantrip_runtime.sql",
    "blob": "3116cb96d9d812d4540ff8210c24e0a0af0cbd30"
  },
  {
    "path": "sql/20260808_44_runtime_feature_choices_spell_mastery.sql",
    "blob": "0d9ec7d003eca7589cce2f77f09f71432f7d8961"
  },
  {
    "path": "scripts/fixtures/forge_starting_spells_original_pg17.sql",
    "blob": "d56ed5ea44289bbb20720c1323f9b22f362b31c5"
  },
  {
    "path": "scripts/fixtures/forge_starting_spells_local_auth_pg17.sql",
    "blob": "4b6eeecdbfba49cca5a74c26e2f88b6d83123897"
  },
  {
    "path": "scripts/fixtures/forge_wizard_starting_spells_local_auth_pg17.sql",
    "blob": "bbf8cece98f46b1008d8e2ff79650647f89a5e20"
  }
];
function verifyJointDeclaredInventory(rows) {
 if (!Array.isArray(rows) || rows.length !== jointDeclaredPins.length) return false;
 const actual = new Map(rows.map(row => [row?.path,row?.blob]));
 return actual.size === jointDeclaredPins.length &&
   jointDeclaredPins.every(pin => actual.get(pin.path) === pin.blob);
}
{
 assert.equal(verifyJointDeclaredInventory(jointDeclaredPins),true);
 assert.equal(verifyJointDeclaredInventory([...jointDeclaredPins].reverse()),true);
 assert.equal(verifyJointDeclaredInventory(jointDeclaredPins.slice(1)),false);
 assert.equal(verifyJointDeclaredInventory([...jointDeclaredPins,jointDeclaredPins[0]]),false);
 assert.equal(verifyJointDeclaredInventory(jointDeclaredPins.map((p,i)=>i===0?{...p,blob:sha('drift')}:p)),false);
 assert.equal(verifyJointDeclaredInventory(jointDeclaredPins.map((p,i)=>i===0?{...p,path:census}:p)),false);
 const nodes=observedBoundaryNodes(observedSourceRoots);
 const result=verifyManifest({...fixture,nodes,roots:observedSourceRoots.map(r=>r.path)});
 assert.equal(result.closureProven,false);
 assert.equal(result.bypassAuthorized,false);
 assert.equal(result.recommendation,'full');
 console.log('Joint declared inventory model passed: '+jointDeclaredPins.length+' pins; runtime closure unresolved');
}

 // Source custody only: bind declared pins to a complete historical signed tree.
function verifyJointTree(rows, expectedTree) {
 if (!Array.isArray(rows) || rows.some(r=>!r || r.type!=='blob')) return false;
 try {
   if (nativeTreeOid(rows)!==expectedTree) return false;
   const byPath=new Map(rows.map(r=>[r.path,r]));
   return byPath.size===rows.length && jointDeclaredPins.every(p=>{
     const r=byPath.get(p.path);
     return r?.mode==='100644' && r.blob===p.blob;
   });
 } catch { return false; }
}
{
 const commit='6e3195708340505aaa85a6b09b6e08e3c88249f0';
 const tree='01e744bb948add770161babc1c3bd40ca52dfffb';
 assert.equal(boundCommitTree(custodyGit(['cat-file','commit',commit]),commit),tree);
 const rows=custodyGit(['ls-tree','-r','-z',commit]).split('\0').filter(Boolean).map(row=>{
   const tab=row.indexOf('\t');
   assert.ok(tab>0);
   const [mode,type,blob]=row.slice(0,tab).split(' ');
   return {mode,type,blob,path:row.slice(tab+1)};
 });
 assert.equal(verifyJointTree(rows,tree),true);
 const target=jointDeclaredPins[0].path;
 assert.equal(verifyJointTree(rows.filter(r=>r.path!==target),tree),false);
 assert.equal(verifyJointTree(rows.slice(1),tree),false);
 assert.equal(verifyJointTree(rows.map(r=>r.path===target?{...r,blob:sha('drift')}:r),tree),false);
 assert.equal(verifyJointTree(rows.map(r=>r.path===target?{...r,type:'tree'}:r),tree),false);
 assert.equal(verifyJointTree(rows.map(r=>r.path===target?{...r,mode:'120000'}:r),tree),false);
 assert.equal(verifyJointTree([...rows,rows[0]],tree),false);
 console.log('Pinned signed tree inventory verified; runtime closure and bypass remain unproven');
}

 // Finite research disposition: synthetic evidence flags are not authorization.
function assessResearchCompletion(evidence) {
 const required = ['authenticatedCompleteDiff','candidateDependencyClosure',
   'unchangedWorkflowTrust','requiredStatusSemantics','ownerIntegrationApproval'];
 const missing = required.filter(key => !Object.hasOwn(evidence ?? {},key) || evidence[key] !== true);
 return {missing, readyForOwnerReview:missing.length===0,
   bypassAuthorized:false, recommendation:'full', signedAccepted:false};
}
{
 const complete = {authenticatedCompleteDiff:true,candidateDependencyClosure:true,
   unchangedWorkflowTrust:true,requiredStatusSemantics:true,ownerIntegrationApproval:true};
 assert.deepEqual(assessResearchCompletion(complete),
   {missing:[],readyForOwnerReview:true,bypassAuthorized:false,recommendation:'full',signedAccepted:false});
 for (const key of Object.keys(complete)) {
   for (const value of [false,undefined,null,'true',1]) {
     const result=assessResearchCompletion({...complete,[key]:value});
     assert.deepEqual(result.missing,[key]);
     assert.equal(result.readyForOwnerReview,false);
     assert.equal(result.bypassAuthorized,false);
     assert.equal(result.recommendation,'full');
     assert.equal(result.signedAccepted,false);
   }
   const omitted={...complete}; delete omitted[key];
   assert.deepEqual(assessResearchCompletion(omitted).missing,[key]);
 }
 assert.equal(assessResearchCompletion(null).missing.length,5);
 assert.equal(assessResearchCompletion(Object.create(complete)).missing.length,5);
 const boundaryTree = observedSourceRoots.map(({ path, blob }) => ({ path, blob, mode: '100644' }));
 const boundaryManifest = verifyManifest({
   ...fixture,
   tree: [...boundaryTree, fixture.tree.find(entry => entry.path === census)],
   roots: boundaryTree.map(entry => entry.path),
   nodes: observedBoundaryNodes(boundaryTree),
 });
 assert.deepEqual(assessResearchCompletion({
   ...complete,
   candidateDependencyClosure: boundaryManifest.closureProven,
 }), {
   missing: ['candidateDependencyClosure'],
   readyForOwnerReview: false,
   bypassAuthorized: false,
   recommendation: 'full',
   signedAccepted: false,
 });
 console.log('Issue #389 disposition: pinned source roots with unresolved inputs require full validation');
 console.log('Finite research disposition model passed; no live bypass authorized');
}

 // Synthetic receipt identity binding; matching identities do not authenticate evidence.
function bindResearchReceipt(receipt, expected) {
 const keys=['base','head','workflowBlob'];
 const valid=x=>typeof x==='string' && /^[0-9a-f]{40}$/.test(x) && !/^0+$/.test(x);
 const matches=keys.every(k=>Object.hasOwn(receipt??{},k) &&
   Object.hasOwn(expected??{},k) && valid(expected[k]) && receipt[k]===expected[k]);
 return {identityMatches:matches, authenticated:false, bypassAuthorized:false,
   recommendation:'full', signedAccepted:false};
}
{
 const expected={base:'1'.repeat(40),head:'2'.repeat(40),workflowBlob:'7343fcffdca0ee76c0785b6e9e341b48a7951d2e'};
 assert.deepEqual(bindResearchReceipt({...expected},expected),{identityMatches:true,
   authenticated:false,bypassAuthorized:false,recommendation:'full',signedAccepted:false});
 for(const key of Object.keys(expected)){
   const missing={...expected}; delete missing[key];
   for(const receipt of [missing,{...expected,[key]:'3'.repeat(40)},Object.create(expected)]){
     assert.equal(bindResearchReceipt(receipt,expected).identityMatches,false);
   }
   for(const invalid of [null,'','0'.repeat(40),'A'.repeat(40)]){
     const bad={...expected,[key]:invalid};
     assert.equal(bindResearchReceipt(bad,bad).identityMatches,false);
   }
 }
 assert.equal(bindResearchReceipt(null,expected).identityMatches,false);
 assert.equal(bindResearchReceipt(expected,null).identityMatches,false);
 console.log('Synthetic receipt identity binding passed; authentication and authorization remain unproven');
}

 // Bounded default-reader dependency enumeration, reviewed against source blob
 // 18702c6948ad90772fd680585331fdaff9d2a7a9. Injected readers remain unresolved.
const defaultReaderPins = [
 ['01_forge_immutable_intent.sql','99bceee24c1718570237e70a65fe3172f4c9fbc9'],
 ['02_npc_profile_stage1.sql','9dfe44eee49df6ead8c8ccfc7a0454a996b8bee3'],
 ['03_npc_dossier_stage2.sql','afdd2849c3ae2be5929fd8c11c9b4e19f4f6a7ac'],
 ['04_private_story_stage3.sql','01e48823ac3a46aa5880e98200e97c2595501ce7'],
 ['05_inventory_constraint_rls.sql','4532ddb8db642d0d0ab14646a3e87c034d4134c6'],
 ['06_story_complete_nonce_i1c.sql','91f5fb918bf205f2d4462e2ff0089f656601328e']
].map(([file,blob])=>({path:'scripts/integration/c34/sources/'+file,blob}));
function resolveDefaultReaderInventory(sourceBlob,readerKind,rows){
 const fail=()=>({edges:[],defaultReaderResolved:false,closureProven:false,bypassAuthorized:false,recommendation:'full'});
 if(sourceBlob!==observedSourceRoots[0].blob||readerKind!=='default'||!Array.isArray(rows))return fail();
 for(const pin of defaultReaderPins){
   const matches=rows.filter(r=>r?.path===pin.path);
   if(matches.length!==1||matches[0].blob!==pin.blob||matches[0].mode!=='100644')return fail();
 }
 return {...fail(),edges:defaultReaderPins.map(p=>p.path),defaultReaderResolved:true};
}
{
 const rows=defaultReaderPins.map(p=>({...p,mode:'100644'}));
 const blob=observedSourceRoots[0].blob;
 const good=resolveDefaultReaderInventory(blob,'default',rows);
 assert.equal(good.defaultReaderResolved,true);
 assert.equal(good.edges.length,6);
 for(const result of [good,resolveDefaultReaderInventory(blob,'injected',rows),
 resolveDefaultReaderInventory('0'.repeat(40),'default',rows),
 resolveDefaultReaderInventory(blob,'default',rows.slice(1)),
 resolveDefaultReaderInventory(blob,'default',[...rows,rows[0]]),
 resolveDefaultReaderInventory(blob,'default',rows.map((r,i)=>i? r:{...r,mode:'120000'})),
 resolveDefaultReaderInventory(blob,'default',rows.map((r,i)=>i? r:{...r,blob:'0'.repeat(40)}))]){
   assert.equal(result.closureProven,false);
   assert.equal(result.bypassAuthorized,false);
   assert.equal(result.recommendation,'full');
   if(result!==good){assert.equal(result.defaultReaderResolved,false);assert.deepEqual(result.edges,[]);}
 }
 console.log('Default reader six-stage inventory model passed; injected readers and runtime closure unresolved');
}

 // Bind the six-stage default reader to the historical signed Git tree.
 // This proves tracked identities, not injected-reader or runtime closure.
{
 const commit='6e3195708340505aaa85a6b09b6e08e3c88249f0';
 const tree='01e744bb948add770161babc1c3bd40ca52dfffb';
 assert.equal(boundCommitTree(custodyGit(['cat-file','commit',commit]),commit),tree);
 const rows=custodyGit(['ls-tree','-r','-z',commit]).split('\0').filter(Boolean).map(row=>{
   const tab=row.indexOf('\t');
   assert.ok(tab>0);
   const [mode,type,blob]=row.slice(0,tab).split(' ');
   return {mode,type,blob,path:row.slice(tab+1)};
 });
 const verify=inventory=>{
   if(!verifyJointTree(inventory,tree)) return false;
   const validator=inventory.filter(r=>r.path===observedSourceRoots[0].path);
   return validator.length===1 && validator[0].mode==='100644' &&
     resolveDefaultReaderInventory(validator[0].blob,'default',inventory).defaultReaderResolved;
 };
 assert.equal(verify(rows),true);
 for(const pin of [...defaultReaderPins,observedSourceRoots[0]]){
   assert.equal(verify(rows.filter(r=>r.path!==pin.path)),false);
   assert.equal(verify(rows.map(r=>r.path===pin.path?{...r,blob:sha('drift')}:r)),false);
   assert.equal(verify(rows.map(r=>r.path===pin.path?{...r,mode:'120000'}:r)),false);
 }
 assert.equal(verify([...rows,rows[0]]),false);
 console.log('Historical signed tree binds six default-reader sources and validator; runtime closure unresolved');
}

 // Run the pinned workflow's source contract command without starting the signed suite.
{
 const { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } = await import('node:fs');
 const { tmpdir } = await import('node:os');
 const { dirname, join } = await import('node:path');
 const { spawnSync } = await import('node:child_process');
 const commit = '6e3195708340505aaa85a6b09b6e08e3c88249f0';
 const validator = observedSourceRoots[0];
 const workflow = readFileSync(new URL('./fixtures/c34-current-signed-workflow.yml.txt', import.meta.url), 'utf8');
 assert.equal(sha(workflow), signedBlob);
 assert.deepEqual(workflow.split(/\r?\n/).map(line => line.trim())
   .filter(line => line.startsWith('node ' + validator.path)), ['node ' + validator.path + ' --json']);
 const dir = mkdtempSync(join(tmpdir(), 'c34-source-contract-cli-'));
 try {
   for (const pin of [validator, ...defaultReaderPins]) {
     const object = spawnSync('git', ['show', commit + ':' + pin.path], { timeout: 10000 });
     assert.ifError(object.error);
     assert.equal(object.status, 0);
     assert.equal(sha(object.stdout), pin.blob);
     const destination = join(dir, pin.path);
     mkdirSync(dirname(destination), { recursive: true });
     writeFileSync(destination, object.stdout);
   }
   const run = () => spawnSync(process.execPath, [validator.path, '--json'], {
     cwd: dir, encoding: 'utf8', timeout: 10000,
   });
   const complete = run();
   assert.ifError(complete.error);
   assert.equal(complete.status, 0, complete.stderr);
   const report = JSON.parse(complete.stdout);
   assert.equal(report.sourceIntegrity, 'PASS');
   assert.equal(report.releaseBlocked, true);
   assert.deepEqual(report.stages.map(stage => stage.gitBlobSha), defaultReaderPins.map(pin => pin.blob));
   const contract = custodyGit(['show', commit + ':scripts/integration/c34/test_source_contract.mjs']);
   assert.equal(sha(contract), '331eb7a997294a1b6761e64b896553bdba7172ec');
   assert.match(contract, /const load = \(file\) => fs\.readFileSync\(path\.join\(dir, "sources", file\)\);/);
   assert.match(contract, /\bauditSources\(load\)/);
   const { pathToFileURL } = await import('node:url');
   const { auditSources } = await import(pathToFileURL(join(dir, validator.path)).href);
   const sourceDirectory = dirname(validator.path) + '/sources/';
   const reads = [];
   const read = file => {
     const input = sourceDirectory + file;
     assert.ok(defaultReaderPins.some(pin => pin.path === input), 'Unpinned source contract read: ' + input);
     reads.push(input);
     return readFileSync(join(dir, input));
   };
   const injectedReport = auditSources(read);
   assert.deepEqual(reads, defaultReaderPins.map(pin => pin.path));
   assert.deepEqual(injectedReport, report);
   console.log('Pinned source contract injected reader matched the CLI report and all six ordered input paths');
   const expectedTrace = reads.slice(0, 3);
   const driftPath = expectedTrace.at(-1);
   reads.length = 0;
   assert.throws(() => auditSources(file => {
     const original = read(file);
     return sourceDirectory + file === driftPath
       ? Buffer.concat([original, Buffer.from('\n-- synthetic drift\n')])
       : original;
   }), error => error.code === 'ERR_ASSERTION' &&
     error.message.split('\n', 1)[0] === driftPath.slice(sourceDirectory.length) + ': original Git blob drift; stop');
   assert.deepEqual(reads, expectedTrace);
   console.log('Pinned source contract rejected third-input drift after three of six baseline reads');
   const missingPath = defaultReaderPins.at(-1).path;
   rmSync(join(dir, missingPath));
   const missing = run();
   assert.ifError(missing.error);
   assert.equal(missing.status, 1);
   assert.ok(missing.stderr.includes('ENOENT') && missing.stderr.includes(missingPath));
   console.log('Pinned source contract workflow command checked six default-reader inputs and rejected a missing input');
 } finally {
   rmSync(dir, { recursive: true, force: true });
 }
}

 // Inspect two signed entry points without executing their subprocesses.
{
 const { readFileSync } = await import('node:fs');
 const workflow = readFileSync(new URL('./fixtures/c34-current-signed-workflow.yml.txt', import.meta.url), 'utf8');
 assert.equal(sha(workflow), signedBlob);
 const commands = workflow.split(/\r?\n/).map(line => line.trim());
 const commit = '6e3195708340505aaa85a6b09b6e08e3c88249f0';
 const runners = [
   ['scripts/integration/c34/fixtures/original_i1c_forge_private_story_nonce_local_auth.mjs', '90fb3058bc1c93ef72a331bad0747920c3c1202e'],
   ['scripts/integration/c34/test_joint_pg17_local_auth.mjs', 'd36cbb3ae355aa7b7debba8631e2114ffb6675d3'],
 ];
 for (const [path, blob] of runners) {
   assert.ok(commands.includes('node ' + path), path);
   const source = custodyGit(['show', commit + ':' + path]);
   assert.equal(sha(source), blob);
   assert.match(source, /^import \{ spawnSync \} from "node:child_process";$/m);
   assert.match(source, /\bspawnSync\(/);
 }
 const runnerSource = custodyGit(['show', commit + ':' + runners[1][0]]);
 assert.match(runnerSource, /^const sqlFile=\(p\)=>psql\(\["-q","-f",p\]\);$/m);
 const fileArguments = [...runnerSource.matchAll(/^sqlFile\("([^"]+)"\);$/gm)].map(match => match[1]);
 assert.equal(fileArguments.length, 29);
 assert.ok(fileArguments.every(path => safe(path) && path.endsWith('.sql')));
 assert.equal(new Set(fileArguments).size, fileArguments.length);
 const fileRows = custodyGit(['--literal-pathspecs', 'ls-tree', '-r', '-z', commit, '--', ...fileArguments])
   .split('\0').filter(Boolean);
 const verifyFileRows = rows => {
   if (rows.length !== fileArguments.length) return false;
   const files = new Set();
   for (const row of rows) {
     const match = /^100644 blob ([0-9a-f]{40})\t(.+)$/.exec(row);
     if (!match || !fileArguments.includes(match[2]) || files.has(match[2])) return false;
     files.add(match[2]);
   }
   return true;
 };
 assert.equal(verifyFileRows(fileRows), true);
 assert.equal(verifyFileRows(fileRows.slice(1)), false);
 assert.equal(verifyFileRows([...fileRows.slice(1), fileRows[1]]), false);
 // Inventory only standalone literal \i directives rooted at the workflow checkout.
 const includeTarget = line => {
   const match = /^\s*\\i[ \t]+([^ \t]+)[ \t]*$/.exec(line);
   return match && safe(match[1]) && match[1].endsWith('.sql') ? match[1] : null;
 };
 assert.equal(includeTarget('\\i scripts/fixtures/example.sql'), 'scripts/fixtures/example.sql');
 assert.equal(includeTarget('\\i :dynamic'), null);
 assert.equal(includeTarget('\\ir ../outside.sql'), null);
 const collectIncludes = paths => {
   const edges = [];
   for (const path of paths) {
     for (const line of custodyGit(['show', commit + ':' + path]).split(/\r?\n/)) {
       if (!/^\s*\\(?:i|ir|include|include_relative)\b/.test(line)) continue;
       const target = includeTarget(line);
       assert.ok(target, 'Unresolved standalone include syntax in ' + path);
       edges.push({ from: path, target });
     }
   }
   return edges;
 };
 const bindIncludeTargets = edges => {
   const targets = [...new Set(edges.map(edge => edge.target))].sort();
   const rows = custodyGit(['--literal-pathspecs', 'ls-tree', '-r', '-z', commit, '--', ...targets])
     .split('\0').filter(Boolean);
   assert.deepEqual(rows.map(row => {
     const match = /^100644 blob [0-9a-f]{40}\t(.+)$/.exec(row);
     assert.ok(match);
     return match[1];
   }).sort(), targets);
   return targets;
 };
 const forgeSource = custodyGit(['show', commit + ':' + runners[0][0]]);
 const staticImports = source => source.split(/\r?\n/).filter(line => line.startsWith('import ')).map(line => {
   const match = / from "([^"]+)";$/.exec(line);
   assert.ok(match, 'Unresolved static runner import');
   return match[1];
 });
 const forgeImports = staticImports(forgeSource);
 assert.deepEqual(forgeImports, ['node:assert/strict', 'node:crypto', 'node:child_process', '@supabase/supabase-js']);
 const localImport = '../../../utils/c34/readNonMapNpcProfileCandidate.mjs';
 const verifyJointImports = source => assert.deepEqual(staticImports(source), [...forgeImports, localImport]);
 verifyJointImports(runnerSource);
 assert.throws(() => verifyJointImports(runnerSource + '\nimport extra from "synthetic-package";\n'),
   { code: 'ERR_ASSERTION' });
 const { posix } = await import('node:path');
 const localPath = posix.normalize(posix.join(posix.dirname(runners[1][0]), localImport));
 assert.equal(localPath, 'utils/c34/readNonMapNpcProfileCandidate.mjs');
 const readerSource = custodyGit(['show', commit + ':' + localPath]);
 assert.equal(sha(readerSource), '80501d106db9788c466ab39e63a2f6c062a9b0a7');
 assert.deepEqual(staticImports(readerSource), []);
 assert.doesNotMatch(readerSource, /\b(?:import|require)\s*\(/);
 const readerTargets = source => [...source.matchAll(/\bclient\.(rpc|from)\s*\(\s*(?:"([a-z_0-9]+)"(?=\s*[,)]))?/g)]
   .map(([, method, target]) => {
     assert.ok(target, 'Unresolved NPC reader client target');
     return [method, target];
   });
 assert.deepEqual(readerTargets(readerSource).sort(), [
   ['from', 'character_backstory_secrets'],
   ['from', 'character_sheets'],
   ['rpc', 'can_edit_creator_backstory_v1'],
   ['rpc', 'get_character_editor_narrative_v1'],
   ['rpc', 'get_npc_dossier_admin_v1'],
   ['rpc', 'get_npc_profile_visible_v1'],
   ['rpc', 'is_admin'],
 ]);
 assert.equal([...readerSource.matchAll(/\bclient\.auth\.getUser\s*\(/g)].length, 2);
 assert.throws(() => readerTargets(readerSource + '\nclient.rpc(dynamicTarget);\n'),
   /Unresolved NPC reader client target/);
 console.log('Pinned NPC reader: five RPC targets, two relation targets and two auth call sites');
 console.log('Pinned joint runner: Forge static imports plus one Git-backed local module');
 const readPinnedJson = (path, blob) => {
   const source = custodyGit(['show', commit + ':' + path]);
   assert.equal(sha(source), blob, path);
   return JSON.parse(source);
 };
 const manifest = readPinnedJson('package.json', '36ece2419cb3647051b9e3fe24ce60e51f0b10c0');
 const lockfile = readPinnedJson('package-lock.json', '5eebe9b6be13f233a7d8c6311ed6e55aec57fa7a');
 assert.equal(sha(custodyGit(['show', commit + ':.github/workflows/validate-c34-joint-local-auth.yml'])), signedBlob);
 const verifyRootInstall = source => {
   const lines = source.split(/\r?\n/);
   const checkout = lines.indexOf('      - name: Checkout current research head');
   const install = lines.indexOf('      - name: Install lockfile-pinned application dependencies');
   assert.ok(checkout >= 0 && install > checkout);
   assert.deepEqual(lines.slice(checkout + 1, checkout + 5), [
     '        uses: actions/checkout@v4',
     '        with:',
     '          persist-credentials: false',
     '      - name: Pin Node 22',
   ]);
   assert.doesNotMatch(lines.slice(0, install).join('\n'), /^\s*(?:defaults|working-directory):/m);
   assert.deepEqual(lines.slice(install + 1, install + 3), [
     '        run: npm ci --ignore-scripts --no-audit --no-fund',
     '      - name: Prepare disposable Supabase PostgreSQL 17 and GoTrue project',
   ]);
 };
 verifyRootInstall(workflow);
 assert.throws(() => verifyRootInstall(workflow.replace('          persist-credentials: false',
   '          persist-credentials: false\n          path: synthetic')), { code: 'ERR_ASSERTION' });
 assert.throws(() => verifyRootInstall(workflow.replace('run: npm ci --ignore-scripts', 'run: npm install --ignore-scripts')),
   { code: 'ERR_ASSERTION' });
 console.log('Pinned workflow: root npm ci tied to historical checkout and lockfile blobs');
 const heldCommit = '4f5f8ff7587aff1a68f21581ad68a4752789f54a';
 const verifyHeldInstall = source => {
   const lines = source.split(/\r?\n/);
   const checkout = lines.indexOf('      - name: Checkout original #345 browser app at pinned historical commit');
   const install = lines.indexOf('      - name: Install held app and local-only Chromium tooling separately');
   assert.ok(checkout >= 0 && install > checkout);
   assert.deepEqual(lines.slice(checkout + 1, checkout + 6), [
     '        uses: actions/checkout@v4',
     '        with:',
     '          ref: ' + heldCommit,
     '          path: held345',
     '          persist-credentials: false',
   ]);
   assert.ok(lines.slice(checkout, install).includes(
     '          test "$(git -C held345 rev-parse HEAD)" = ' + heldCommit));
   assert.deepEqual(lines.slice(install + 1, install + 5), [
     '        shell: bash',
     '        run: |',
     '          set -euo pipefail',
     '          (cd held345 && npm ci --ignore-scripts --no-audit --no-fund)',
   ]);
 };
 verifyHeldInstall(workflow);
 assert.throws(() => verifyHeldInstall(workflow.replace('ref: ' + heldCommit, 'ref: main')),
   { code: 'ERR_ASSERTION' });
 assert.throws(() => verifyHeldInstall(workflow.replace('(cd held345 && npm ci', '(cd . && npm ci')),
   { code: 'ERR_ASSERTION' });
 console.log('Pinned workflow: held browser checkout identity and separate npm ci verified');
 const verifyBrowserToolInstall = source => {
   const lines = source.replace(/\\\r?\n[ \t]*/g, '').split(/\r?\n/);
   const step = lines.indexOf('      - name: Install held app and local-only Chromium tooling separately');
   assert.ok(step >= 0);
   const end = lines.findIndex((line, index) => index > step && line.startsWith('      - name: '));
   assert.ok(end > step);
   const installs = lines.slice(step, end).map(line => line.trim()).filter(line => line.startsWith('npm install '));
   assert.deepEqual(installs, [
     'npm install --prefix "$RUNNER_TEMP/c34-t20-browser-tools" ' +
     '--no-save --package-lock=false --no-audit --no-fund --no-progress esbuild@0.25.12 playwright-core@1.56.1',
   ]);
 };
 verifyBrowserToolInstall(workflow);
 for (const [original, substitute] of [
   ['esbuild@0.25.12', 'esbuild@latest'],
   ['--package-lock=false', '--package-lock=true'],
 ]) {
   assert.throws(() => verifyBrowserToolInstall(workflow.replace(original, substitute)),
     { code: 'ERR_ASSERTION' });
 }
 console.log('Pinned Chromium tooling: two direct versions and separate install without an npm lockfile verified');
 const verifyHeldChromium = source => {
   const lines = source.split(/\r?\n/);
   const start = lines.indexOf('      - name: T20 original #345 Chromium creator/Profile/PDF and real Next town/inventory');
   const end = lines.findIndex((line, index) => index > start && line.startsWith('      - name: '));
   assert.ok(start >= 0 && end > start);
   const step = lines.slice(start, end).map(line => line.trim());
   const selection = 'export C33_BROWSER_CHROME="$(command -v google-chrome || command -v chromium || ' +
     'command -v chromium-browser || true)"';
   const index = step.indexOf(selection);
   assert.ok(index >= 0, 'Missing ordered local Chromium lookup');
   assert.match(step[index + 1], /^test -n "\$C33_BROWSER_CHROME" \|\| \{ .*; exit 1; \}$/);
   for (const script of ['verify_c33_creator_backstory_dom.mjs', 'verify_c33_next_town_route.mjs']) {
     assert.ok(step.indexOf('(cd held345 && node scripts/browser/' + script + ')') > index + 1);
   }
 };
 verifyHeldChromium(workflow);
 assert.throws(() => verifyHeldChromium(workflow.replace('command -v google-chrome || command -v chromium',
   'command -v chromium || command -v google-chrome')), /Missing ordered local Chromium lookup/);
 assert.throws(() => verifyHeldChromium(workflow.replace("exit 1; }\n          # C34-only", "true; }\n          # C34-only")),
   { code: 'ERR_ASSERTION' });
 console.log('Pinned held browser checks: ordered local Chromium lookup and missing-browser failure verified');
 const heldBrowserScripts = [
   ['verify_c33_creator_backstory_dom.mjs', '7b3a813d11d4b9e0fcd1ba8aef9d4e8463f58aa4', 'chrome'],
   ['verify_c33_next_town_route.mjs', 'd19b134fdb4e4b58833fe339f918c027959eae02', 'e.C33_BROWSER_CHROME'],
 ];
 for (const [name, blob, executable] of heldBrowserScripts) {
   assert.ok(commands.includes('scripts/browser/' + name + ' ' + blob));
   const source = custodyGit(['show', commit + ':scripts/integration/c34/preserved/held345/scripts/browser/' + name]);
   assert.equal(sha(source), blob, name);
   if (executable === 'chrome') {
     assert.match(source, /^const env=process\.env;$/m);
     assert.match(source, /\bchrome=env\.C33_BROWSER_CHROME;/);
     assert.match(source, /assert\.ok\(chrome&&path\.isAbsolute\(chrome\)/);
   } else {
     assert.match(source, /^const e=process\.env;$/m);
     assert.match(source, /assert\.ok\(path\.isAbsolute\(e\.C33_BROWSER_CHROME\|\|""\)\)/);
   }
   const verifyLaunch = text => assert.deepEqual(
     [...text.matchAll(/\bchromium\.launch\(\{executablePath:([^,]+),/g)].map(match => match[1]),
     [executable],
   );
   verifyLaunch(source);
   assert.throws(() => verifyLaunch(source.replace('executablePath:' + executable, 'executablePath:other')),
     { code: 'ERR_ASSERTION' });
 }
 console.log('Pinned held scripts: exported Chromium path reaches both executablePath options');
 const pdfScript = 'scripts/browser/verify_c33_npc_pdf_visual.mjs';
 const pdfBlob = '1ee0f29a5c017906f2029eff25a9b1c1b88c5760';
 assert.ok(commands.includes(pdfScript + ' ' + pdfBlob));
 const pdfSource = custodyGit(['show', commit + ':scripts/integration/c34/preserved/held345/' + pdfScript]);
 assert.equal(sha(pdfSource), pdfBlob, pdfScript);
 const verifyPdfImports = source => {
   const imports = staticImports(source);
   assert.deepEqual(imports.filter(name => name.startsWith('node:')),
     ['node:assert/strict', 'node:fs', 'node:os', 'node:path', 'node:child_process']);
   assert.deepEqual(imports.filter(name => !name.startsWith('node:') && !name.startsWith('.')), ['pdf-lib']);
   assert.deepEqual(imports.filter(name => name.startsWith('.')).map(name => posix.join(posix.dirname(pdfScript), name)),
     ['utils/printableCharacterSheet.js', 'utils/officialCharacterSheetPdf.js']);
 };
 verifyPdfImports(pdfSource);
 assert.throws(() => verifyPdfImports(pdfSource.replace('../../utils/officialCharacterSheetPdf.js', '../../utils/other.js')),
   { code: 'ERR_ASSERTION' });
 assert.equal(manifest.dependencies['pdf-lib'], '^1.17.1');
 assert.equal(lockfile.packages[''].dependencies['pdf-lib'], manifest.dependencies['pdf-lib']);
 assert.equal(lockfile.packages['node_modules/pdf-lib'].version, '1.17.1');
 const printableSheetPath = 'utils/printableCharacterSheet.js';
 const printableSheetSource = custodyGit(['show', commit + ':' + printableSheetPath]);
 assert.equal(sha(printableSheetSource), 'adbb1ca2a5482622711f0ec5601d42cd0d8bd7ae');
 console.log('Pinned held PDF imports: five built-ins, pdf-lib and two local paths verified');
 const heldPdfModuleBlob = 'c3ba3651e2e3d8aafbae3b4ad195d53ee25199f0';
 // The held checkout and the root checkout share the pinned lockfile blob.
 const pdfPackagePath = 'node_modules/pdf-lib';
 const pdfTslibPath = pdfPackagePath + '/node_modules/tslib';
 const pdfLockEntries = [
   [pdfPackagePath, '1.17.1', {
     '@pdf-lib/standard-fonts': '^1.0.0', '@pdf-lib/upng': '^1.0.1', pako: '^1.0.11', tslib: '^1.11.1',
   }],
   ['node_modules/@pdf-lib/standard-fonts', '1.0.0', { pako: '^1.0.6' }],
   ['node_modules/@pdf-lib/upng', '1.0.1', { pako: '^1.0.10' }],
   ['node_modules/pako', '1.0.11', {}],
   [pdfTslibPath, '1.14.1', {}],
 ];
 const verifyPdfLockGraph = packages => {
   for (const [path, version, dependencies] of pdfLockEntries) {
     const entry = packages[path];
     assert.equal(entry?.version, version, path);
     assert.deepEqual(entry.dependencies ?? {}, dependencies, path);
     for (const field of ['optionalDependencies', 'peerDependencies']) {
       assert.deepEqual(entry[field] ?? {}, {}, path + ' ' + field);
     }
     const name = path.split('node_modules/').at(-1);
     const expectedUrl = 'https://registry.npmjs.org/' + name + '/-/' + posix.basename(name) + '-' + version + '.tgz';
     assert.equal(entry.resolved, expectedUrl, 'Unexpected PDF package registry URL: ' + path);
     assert.match(entry.integrity, /^sha512-[A-Za-z0-9+/]{86}==$/, path);
     for (const name of Object.keys(dependencies)) {
       if (path === pdfPackagePath && name === 'tslib') continue;
       assert.equal(packages[path + '/node_modules/' + name], undefined, 'Shadowed PDF dependency: ' + name);
     }
   }
 };
 verifyPdfLockGraph(lockfile.packages);
 const missingPdfTslib = { ...lockfile.packages };
 delete missingPdfTslib[pdfTslibPath];
 assert.throws(() => verifyPdfLockGraph(missingPdfTslib), { code: 'ERR_ASSERTION' });
 assert.throws(() => verifyPdfLockGraph({
   ...lockfile.packages, [pdfPackagePath + '/node_modules/pako']: { version: '1.0.11' },
 }), /Shadowed PDF dependency: pako/);
 assert.throws(() => verifyPdfLockGraph({
   ...lockfile.packages,
   [pdfPackagePath]: { ...lockfile.packages[pdfPackagePath], resolved: 'https://example.invalid/pdf-lib-1.17.1.tgz' },
 }), /Unexpected PDF package registry URL/);
 console.log('Held PDF lockfile: five package entries verified, including nested tslib 1.14.1');
 const heldPlayerTextPath = 'utils/playerFacingText.js';
 // GitHub's Contents API confirmed this path and blob at heldCommit.
 // The identical blob is available in the independent branch's history.
 const heldPlayerTextBlob = 'f674e235bb9ba717730c75bbcbe466056a1b5378';
 const playerTextHistory = 'a97c8f9984118f4c276c9a6169d75e6db6587186';
 const verifyHeldPlayerText = bytes =>
   assert.equal(sha(bytes), heldPlayerTextBlob, 'Held player-facing text blob mismatch');
 const playerTextBytes = custodyGit(['show', playerTextHistory + ':' + heldPlayerTextPath]);
 verifyHeldPlayerText(playerTextBytes);
 assert.throws(() => verifyHeldPlayerText(playerTextBytes + '\n'), /Held player-facing text blob mismatch/);
 console.log('Held player-facing text: offline historical blob matches the verified held path pin');
 // The pinned printable sheet uses both single-line and multiline named imports.
 // GitHub verified each target path at heldCommit; matching blobs are available offline.
 const printableSheetTargets = [
   ['utils/characterSheetRules.js', commit, '2eda6512e44bf54a1bc6fc282469fc52b998b339'],
   ['utils/characterSheetActions.js', commit, '61da2e89823c7bf6dfb3b1c86a063fdbacad5911'],
   [heldPlayerTextPath, playerTextHistory, heldPlayerTextBlob],
 ];
 const verifyHeldNamedImports = (source, importerPath, targetPaths) => {
   const imports = [...source.matchAll(/^import\s+\{[^}]*\}\s+from\s+"(\.\/[^"]+)";$/gm)];
   assert.doesNotMatch(source, /\b(?:import|require)\s*\(/, 'Dynamic held module dependency');
   assert.equal(imports.length, [...source.matchAll(/^import\b/gm)].length, 'Unresolved held module import');
   assert.deepEqual(imports.map(match => posix.join(posix.dirname(importerPath), match[1])),
     targetPaths);
 };
 const verifyPrintableSheetImports = source =>
   verifyHeldNamedImports(source, printableSheetPath, printableSheetTargets.map(([path]) => path));
 verifyPrintableSheetImports(printableSheetSource);
 assert.throws(() => verifyPrintableSheetImports(printableSheetSource.replace('./characterSheetRules.js', './other.js')),
   { code: 'ERR_ASSERTION' });
 assert.throws(() => verifyPrintableSheetImports(printableSheetSource + '\nimport(target);\n'),
   /Dynamic held module dependency/);
 for (const [path, history, blob] of printableSheetTargets) {
   assert.equal(sha(custodyGit(['show', history + ':' + path])), blob, path);
 }
 console.log('Held printable sheet: three direct imports match held path pins; transitive dependencies unresolved');
 // Source-only review of the exact rules blob found no module-loading edges.
 const [rulesPath, rulesHistory, rulesBlob] = printableSheetTargets[0];
 const rulesSource = custodyGit(['show', rulesHistory + ':' + rulesPath]);
 assert.equal(sha(rulesSource), rulesBlob, rulesPath);
 const verifyNoModuleReferences = (source, path) => {
   assert.doesNotMatch(source, /\b(?:import|require)\b|^\s*export\s*(?:\*|\{)/m,
     'Unresolved module reference in ' + path);
 };
 verifyNoModuleReferences(rulesSource, rulesPath);
 for (const reference of [
   'import "./other.js";',
   'import(target);',
   'require(target);',
   'export { rule } from "./other.js";',
 ]) {
   assert.throws(() => verifyNoModuleReferences(rulesSource + '\n' + reference, rulesPath),
     /Unresolved module reference in utils\/characterSheetRules\.js/);
 }
 console.log('Held character sheet rules: pinned source has no direct module references');
 const [actionsPath, actionsHistory, actionsBlob] = printableSheetTargets[1];
 const actionsSource = custodyGit(['show', actionsHistory + ':' + actionsPath]);
 assert.equal(sha(actionsSource), actionsBlob, actionsPath);
 const proficiencyPath = 'utils/characterRuntimeProficiencies.js';
 const verifyActionsImports = source => verifyHeldNamedImports(source, actionsPath, [proficiencyPath]);
 verifyActionsImports(actionsSource);
 assert.throws(() => verifyActionsImports(actionsSource.replace('./characterRuntimeProficiencies.js', './other.js')),
   { code: 'ERR_ASSERTION' });
 assert.throws(() => verifyActionsImports(actionsSource + '\nimport(target);\n'), /Dynamic held module dependency/);
 // The held checkout and the local historical checkout agree on the target blob.
 const proficiencySource = custodyGit(['show', commit + ':' + proficiencyPath]);
 assert.equal(sha(proficiencySource),
   '73bdd10cbeee359e1bc68d77bf0f79074ce0f0cc', proficiencyPath);
 console.log('Held character sheet actions: direct import matches the held runtime proficiencies path pin');
 verifyNoModuleReferences(proficiencySource, proficiencyPath);
 assert.throws(() => verifyNoModuleReferences(proficiencySource + '\n  import(target);\n', proficiencyPath),
   /Unresolved module reference in utils\/characterRuntimeProficiencies\.js/);
 console.log('Held runtime proficiencies: pinned source has no direct module references');
 // Exempt only the reviewed local export statement in the pinned source.
 const verifyPlayerTextReferences = source => verifyNoModuleReferences(
   source.replace(/^export \{ isInternalReferenceLine \};\r?$/m, ''),
   heldPlayerTextPath,
 );
 verifyPlayerTextReferences(playerTextBytes);
 const reexportedPlayerText = playerTextBytes.replace(
   'export { isInternalReferenceLine };',
   'export { isInternalReferenceLine } from "./other.js";',
 );
 assert.notEqual(reexportedPlayerText, playerTextBytes);
 assert.throws(() => verifyPlayerTextReferences(reexportedPlayerText),
   /Unresolved module reference in utils\/playerFacingText\.js/);
 console.log('Held player-facing text: pinned local export introduces no direct module references');
 const verifyHeldPdfFonts = source => {
   const fontCalls = [...source.matchAll(/\bembedFont\(([^\n]*)\)/g)].map(match => match[1]);
   assert.deepEqual(fontCalls, ['StandardFonts.Helvetica', 'StandardFonts.HelveticaBold']);
   assert.doesNotMatch(source, /\bregisterFontkit\s*\(/);
 };
 const standardFontFixture = 'await doc.embedFont(StandardFonts.Helvetica);\n' +
   'await doc.embedFont(StandardFonts.HelveticaBold);';
 verifyHeldPdfFonts(standardFontFixture);
 assert.throws(() => verifyHeldPdfFonts(standardFontFixture.replace('StandardFonts.HelveticaBold', 'fontBytes')),
   { code: 'ERR_ASSERTION' });
 const verifyHeldPdfModule = bytes => {
   assert.equal(sha(bytes), heldPdfModuleBlob, 'Held official PDF module blob mismatch');
   const imports = staticImports(bytes.toString('utf8'));
   assert.deepEqual(imports, ['pdf-lib', './playerFacingText.js']);
   assert.equal(posix.join(posix.dirname('utils/officialCharacterSheetPdf.js'), imports[1]), heldPlayerTextPath);
 };
 assert.throws(() => verifyHeldPdfModule(Buffer.from('import { PDFDocument } from "pdf-lib";\n')),
   /Held official PDF module blob mismatch/);
 // The held commit is outside the offline checkout. Check explicitly supplied bytes without executing them.
 const heldPdfModulePath = process.env.C34_HELD_OFFICIAL_PDF_BYTES;
 if (heldPdfModulePath) {
   const heldPdfBytes = readFileSync(heldPdfModulePath);
   verifyHeldPdfModule(heldPdfBytes);
   verifyHeldPdfFonts(heldPdfBytes.toString('utf8'));
   console.log('Held PDF module font choices verified: Helvetica and HelveticaBold');
   console.log('Held official PDF module bytes verified: pdf-lib and playerFacingText.js');
 } else {
   console.log('Held official PDF module bytes unavailable to offline check; runtime closure unresolved');
 }
 const verifyPdfTools = source => {
   assert.deepEqual([...source.matchAll(/\bexecFileSync\(\s*(?:"([^"]+)"\s*,)?/g)].map(match => match[1]),
     ['pdftotext', 'pdftoppm']);
   assert.doesNotMatch(source, /\b(?:C33_BROWSER_CHROME|chromium\.launch)\b/);
 };
 verifyPdfTools(pdfSource);
 assert.throws(() => verifyPdfTools(pdfSource.replace('execFileSync("pdftoppm",', 'execFileSync(tool,')),
   { code: 'ERR_ASSERTION' });
 const pdfStep = commands.indexOf('- name: T20 render original #345 public, GM and dense official PDF pages (synthetic data only)');
 assert.ok(pdfStep >= 0);
 const pdfEnd = commands.findIndex((line, index) => index > pdfStep && line.startsWith('- name: '));
 assert.ok(pdfEnd > pdfStep);
 const pdfCommands = commands.slice(pdfStep, pdfEnd);
 const pdfInvocation = pdfCommands.indexOf('node ' + pdfScript + ')');
 const popplerInstall = pdfCommands.indexOf('sudo apt-get install -y -qq poppler-utils');
 assert.ok(popplerInstall >= 0 && pdfInvocation > popplerInstall);
 assert.deepEqual(pdfCommands.slice(popplerInstall + 1, popplerInstall + 3),
   ['command -v pdftotext', 'command -v pdftoppm']);
 console.log('Pinned held PDF check: Poppler executable names traced from workflow to script');
 const verifyPdfRunnerFontEvidence = (workflowSource, renderCommands) => {
   assert.deepEqual([...workflowSource.matchAll(/^    runs-on: (.+)$/gm)].map(match => match[1]), ['ubuntu-latest']);
   assert.deepEqual(renderCommands.filter(line => /\b(?:poppler-utils|pdftoppm|pdftotext|pdffonts|fc-match|fc-list)\b/.test(line)),
     ['sudo apt-get install -y -qq poppler-utils', 'command -v pdftotext', 'command -v pdftoppm']);
   assert.match(workflowSource, /^          name: c34-t20-held345-synthetic-pdf-page-previews\n          path: \$\{\{ runner\.temp \}\}\/c34-t20-npc-pdf\/$/m);
 };
 verifyPdfRunnerFontEvidence(workflow, pdfCommands);
 assert.throws(() => verifyPdfRunnerFontEvidence(workflow, [...pdfCommands, 'pdffonts -subst generated.pdf']),
   { code: 'ERR_ASSERTION' });
 assert.throws(() => verifyPdfRunnerFontEvidence(workflow.replace('runs-on: ubuntu-latest', 'runs-on: ubuntu-24.04'), pdfCommands),
   { code: 'ERR_ASSERTION' });
 console.log('Held PDF runner font evidence: floating runner and Poppler install, previews retained, substitution unresolved');
 const pdfTemplatePath = 'public/forms/5E_CharacterSheet_Fillable.pdf';
 // The held checkout's template blob matches the binary in the historical tree.
 const pdfTemplateBytes = execFileSync('git', ['show', commit + ':' + pdfTemplatePath]);
 assert.equal(sha(pdfTemplateBytes), '0c5646e4af9d544ca8bdf906af611f708ed583ce', pdfTemplatePath);
 const verifyPdfFileInputs = source => {
   assert.match(source, /^const root = process\.cwd\(\);$/m);
   assert.deepEqual([...source.matchAll(/\bfs\.readFileSync\(([^\n]+)\);/g)].map(match => match[1]),
     ['path.join(root, "' + pdfTemplatePath + '")', 'file']);
   assert.match(source, /^    const file = prefix \+ "\.jpg";$/m);
   assert.match(source, /^  assert\.equal\(url, "\/forms\/5E_CharacterSheet_Fillable\.pdf", "No external PDF fetch"\);$/m);
 };
 verifyPdfFileInputs(pdfSource);
 assert.throws(() => verifyPdfFileInputs(pdfSource.replace(pdfTemplatePath, 'public/forms/other.pdf')),
   { code: 'ERR_ASSERTION' });
 const verifyPdfWorkingDirectory = step => {
   assert.equal(step[pdfInvocation - 2],
     '(cd held345 && DNDNEXT_PDF_VISUAL_OUT="$RUNNER_TEMP/c34-t20-npc-pdf" ' + String.fromCharCode(92));
 };
 verifyPdfWorkingDirectory(pdfCommands);
 const wrongPdfDirectory = [...pdfCommands];
 wrongPdfDirectory[pdfInvocation - 2] = wrongPdfDirectory[pdfInvocation - 2].replace('cd held345', 'cd .');
 assert.throws(() => verifyPdfWorkingDirectory(wrongPdfDirectory), { code: 'ERR_ASSERTION' });
 console.log('Held PDF filesystem: pinned binary template, held checkout working directory and generated JPEG read traced');
 // Bind only matching objects to the historical tree. The held generator
 // differs from the generator at this path in that tree.
 const preservedPdfScript = 'scripts/integration/c34/preserved/held345/' + pdfScript;
 const heldGeneratorPath = 'utils/officialCharacterSheetPdf.js';
 const pdfEvidenceRecords = [
   [preservedPdfScript, pdfBlob, [printableSheetPath, heldGeneratorPath, pdfTemplatePath, 'package-lock.json']],
   [printableSheetPath, 'adbb1ca2a5482622711f0ec5601d42cd0d8bd7ae', printableSheetTargets.map(([path]) => path)],
   [rulesPath, rulesBlob, []],
   [actionsPath, actionsBlob, [proficiencyPath]],
   [proficiencyPath, '73bdd10cbeee359e1bc68d77bf0f79074ce0f0cc', []],
   [heldPlayerTextPath, heldPlayerTextBlob, []],
   [pdfTemplatePath, '0c5646e4af9d544ca8bdf906af611f708ed583ce', []],
   ['package-lock.json', '5eebe9b6be13f233a7d8c6311ed6e55aec57fa7a', []],
 ].map(([path, blob, edges]) => ({
   path, blob, mode: '100644', edges, reviewed: true,
   unresolved: path === preservedPdfScript ? ['poppler-runtime', 'runner-font-substitution'] : [],
   dynamicUnknown: false,
   generatedUnknown: path === preservedPdfScript,
 }));
 const pdfEvidenceInput = {
   commit, tree: '01e744bb948add770161babc1c3bd40ca52dfffb',
   roots: [preservedPdfScript], records: pdfEvidenceRecords,
 };
 const pdfEvidence = readDependencyEvidence(pdfEvidenceInput);
 const { nodes: pdfNodes, ...pdfOutcome } = pdfEvidence;
 assert.equal(pdfNodes.length, pdfEvidenceRecords.length);
 assert.deepEqual(pdfOutcome, {
   commit, tree: pdfEvidenceInput.tree,
   inventoryValid: false,
   issues: [
     { kind: 'unresolved-import', path: preservedPdfScript, detail: 'poppler-runtime' },
     { kind: 'unresolved-import', path: preservedPdfScript, detail: 'runner-font-substitution' },
     { kind: 'generated-dependency', path: preservedPdfScript },
     { kind: 'missing-edge-target', path: preservedPdfScript, target: heldGeneratorPath },
   ],
   closureProven: false, bypassAuthorized: false, recommendation: 'full',
 });
 const wrongTreeGenerator = readDependencyEvidence({
   ...pdfEvidenceInput,
   records: [...pdfEvidenceRecords, {
     path: heldGeneratorPath, blob: heldPdfModuleBlob, mode: '100644',
     edges: [heldPlayerTextPath], reviewed: true, unresolved: [],
     dynamicUnknown: false, generatedUnknown: false,
   }],
 });
 assert.deepEqual(wrongTreeGenerator.issues, [
   ...pdfOutcome.issues.slice(0, -1),
   { kind: 'path-pin-mismatch', path: heldGeneratorPath },
   pdfOutcome.issues.at(-1),
 ]);
 assert.equal(wrongTreeGenerator.bypassAuthorized, false);
 console.log('Held PDF dependency adapter: eight Git records bound, runner evidence and generator edge unresolved');
 const { classify, blob: classifierBlob, job: classifierJob } = await import('./test_c34_ci_filter_current_independent.mjs');
 assert.equal(classifierBlob, signedBlob);
 const pdfDiff = {
   event: 'pull_request', sameRepo: true, attempt: 1, cancelled: false,
   forcePush: false, baseStable: true, complete: true, workflowBlob: classifierBlob,
   head: pdfEvidence.commit, headTree: pdfEvidence.tree,
   total: 1, files: [{ path: pdfTemplatePath, status: 'modified' }],
 };
 const fullPdfDecision = {
   recommendation: 'full', signedAcceptance: false, job: classifierJob, eligible: true,
 };
 const docsDiff = { ...pdfDiff, files: [{ path: 'docs/a.md', status: 'modified' }] };
 assert.deepEqual(classify(docsDiff), { ...fullPdfDecision, sourceOnlyCandidate: true });
 assert.deepEqual(classify({ ...pdfDiff, dependencyEvidence: pdfEvidence }), fullPdfDecision);
 assert.deepEqual(classify({ ...docsDiff, dependencyEvidence: pdfEvidence }), fullPdfDecision);
 assert.deepEqual(classify({ ...docsDiff, dependencyEvidence: wrongTreeGenerator }), fullPdfDecision);
 assert.deepEqual(classify({ ...docsDiff, dependencyEvidence: pdfEvidence, sameRepo: false }), {
   ...fullPdfDecision, eligible: false, recommendation: 'preserve-trust-restriction',
 });
 console.log('PDF adapter and classifier: incomplete evidence suppresses source-only candidacy and preserves trust');

 const dependency = '@supabase/supabase-js';
 const packagePath = 'node_modules/' + dependency;
 const matchesForgePackage = lock => lock.lockfileVersion === 3 &&
   manifest.dependencies?.[dependency] === '^2.84.0' &&
   lock.packages?.['']?.dependencies?.[dependency] === manifest.dependencies[dependency] &&
   lock.packages?.[packagePath]?.version === '2.84.0';
 assert.equal(matchesForgePackage(lockfile), true);
 const missingPackage = structuredClone(lockfile);
 delete missingPackage.packages[packagePath];
 assert.equal(matchesForgePackage(missingPackage), false);
 const supabaseChildren = ['auth', 'functions', 'postgrest', 'realtime', 'storage']
   .map(name => '@supabase/' + name + '-js');
 const directPackageVersions = (packages, parent = packagePath) => Object.entries(packages[parent].dependencies)
   .sort(([left], [right]) => left < right ? -1 : Number(left > right))
   .map(([name, declared]) => {
     const entry = packages[parent + '/node_modules/' + name] ?? packages['node_modules/' + name];
     return [name, declared, entry?.version];
   });
 const expectedChildren = supabaseChildren.map(name => [name, '2.84.0', '2.84.0']);
 assert.deepEqual(directPackageVersions(lockfile.packages), expectedChildren);
 const childPath = 'node_modules/' + supabaseChildren[0];
 const missingChild = { ...lockfile.packages };
 delete missingChild[childPath];
 assert.throws(() => assert.deepEqual(directPackageVersions(missingChild), expectedChildren),
   { code: 'ERR_ASSERTION' });
 const shadowedChild = { ...lockfile.packages, [packagePath + '/' + childPath]: { version: '0.0.0' } };
 assert.throws(() => assert.deepEqual(directPackageVersions(shadowedChild), expectedChildren),
   { code: 'ERR_ASSERTION' });
 console.log('Pinned Forge npm metadata: five direct Supabase dependencies verified');
 const expectedSecondLayer = supabaseChildren.map(name => {
   const tslib = ['tslib', '2.8.1', '2.8.1'];
   return name === '@supabase/realtime-js' ? [
     ['@types/phoenix', '^1.6.6', '1.6.6'],
     ['@types/ws', '^8.18.1', '8.18.1'],
     tslib,
     ['ws', '^8.18.2', '8.18.3'],
   ] : [tslib];
 });
 const secondLayer = packages => supabaseChildren.map(name =>
   directPackageVersions(packages, 'node_modules/' + name));
 assert.deepEqual(secondLayer(lockfile.packages), expectedSecondLayer);
 const missingWs = { ...lockfile.packages };
 delete missingWs['node_modules/ws'];
 assert.throws(() => assert.deepEqual(secondLayer(missingWs), expectedSecondLayer),
   { code: 'ERR_ASSERTION' });
 console.log('Pinned Forge npm metadata: eight second-layer dependency edges verified');
 const inspectSecondLayer = packages => {
   for (const name of ['tslib', '@types/phoenix', '@types/ws', 'ws']) {
     const entry = packages['node_modules/' + name];
     assert.deepEqual(entry.optionalDependencies ?? {}, {}, name);
     if (name !== '@types/ws') assert.deepEqual(entry.dependencies ?? {}, {}, name);
     if (name !== 'ws') {
       assert.deepEqual(entry.peerDependencies ?? {}, {}, name);
       assert.deepEqual(entry.peerDependenciesMeta ?? {}, {}, name);
     }
   }
   assert.deepEqual(directPackageVersions(packages, 'node_modules/@types/ws'),
     [['@types/node', '*', '24.10.1']]);
   const ws = packages['node_modules/ws'];
   assert.deepEqual(ws.peerDependencies, { bufferutil: '^4.0.1', 'utf-8-validate': '>=5.0.2' });
   assert.deepEqual(ws.peerDependenciesMeta, { bufferutil: { optional: true }, 'utf-8-validate': { optional: true } });
   for (const peer of Object.keys(ws.peerDependencies)) {
     assert.ok(!Object.hasOwn(packages, 'node_modules/' + peer), peer);
     assert.ok(!Object.hasOwn(packages, 'node_modules/ws/node_modules/' + peer), peer);
   }
 };
 inspectSecondLayer(lockfile.packages);
 assert.throws(() => inspectSecondLayer({
   ...lockfile.packages, 'node_modules/ws/node_modules/bufferutil': { version: '4.0.1' },
 }), { code: 'ERR_ASSERTION' });
 console.log('Pinned Forge npm metadata: one further required edge and two absent optional peers verified');
 const verifyUndiciTypes = packages => {
   const parent = 'node_modules/@types/node';
   const target = 'node_modules/undici-types';
   assert.deepEqual(directPackageVersions(packages, parent), [['undici-types', '~7.16.0', '7.16.0']]);
   assert.ok(!Object.hasOwn(packages, parent + '/' + target));
   for (const field of ['optionalDependencies', 'peerDependencies', 'peerDependenciesMeta']) {
     assert.deepEqual(packages[parent][field] ?? {}, {}, field);
     assert.deepEqual(packages[target][field] ?? {}, {}, field);
   }
   assert.deepEqual(packages[target].dependencies ?? {}, {});
 };
 verifyUndiciTypes(lockfile.packages);
 assert.throws(() => verifyUndiciTypes({
   ...lockfile.packages,
   'node_modules/undici-types': { version: '7.16.0', dependencies: { synthetic: '1.0.0' } },
 }), { code: 'ERR_ASSERTION' });
 console.log('Pinned Forge npm metadata: undici-types dependency terminates in the lockfile');
 console.log('Pinned Forge nonce runner: three built-ins and one direct package bound to historical npm metadata');
 assert.match(forgeSource, /^const sqlFile=\(p\)=>psql\(\["-q","-f",p\]\);$/m);
 const forgeFileArguments = source => {
   const lists = [...source.matchAll(/^for \(const file of \[\n([\s\S]*?)\n\]\) sqlFile\(file\);$/gm)];
   const direct = [...source.matchAll(/^sqlFile\("([^"]+)"\);$/gm)];
   assert.equal(lists.length, 1);
   assert.equal(direct.length, 1);
   assert.equal([...source.matchAll(/\bsqlFile\s*\(/g)].length, 2);
   return [...lists[0][1].split('\n').map(line => {
     const literal = /^  "([^"]+)",?$/.exec(line);
     assert.ok(literal, 'Unresolved Forge SQL file argument');
     return literal[1];
   }), direct[0][1]];
 };
 const forgeFiles = forgeFileArguments(forgeSource);
 assert.equal(forgeFiles.length, 5);
 assert.ok(forgeFiles.every(path => safe(path) && path.endsWith('.sql')));
 assert.equal(bindIncludeTargets(forgeFiles.map(target => ({ target }))).length, 5);
 assert.throws(() => forgeFileArguments(forgeSource.replace('"' + forgeFiles[0] + '"', 'dynamicPath')),
   /Unresolved Forge SQL file argument/);
 console.log('Pinned Forge nonce runner: five literal SQL file arguments bound to regular Git blobs');
 assert.deepEqual(collectIncludes(forgeFiles), [],
   'Unexpected standalone includes in the five pinned Forge SQL inputs');
 console.log('Pinned Forge nonce runner: no standalone includes in its five SQL inputs');
 const includes = collectIncludes(fileArguments);
 assert.equal(includes.length, 20);
 const targets = bindIncludeTargets(includes);
 console.log('Pinned joint runner: 20 standalone include edges bound to historical regular blobs');
 const nested = collectIncludes(targets);
 assert.equal(nested.length, 5);
 const nestedTargets = bindIncludeTargets(nested);
 assert.equal(nestedTargets.length, 5);
 assert.deepEqual(collectIncludes(nestedTargets), [],
   'Unexpected additional standalone includes in the pinned nested targets');
 console.log('Pinned joint runner: no third-level standalone includes in the five nested targets');
 assert.throws(() => bindIncludeTargets(
   [...nested, { target: 'scripts/fixtures/synthetic-absent-c34.sql' }],
 ), { code: 'ERR_ASSERTION' });
 console.log('Pinned joint runner: 5 nested literal includes bound; missing target rejected');

 // Inventory declaration locations in pinned SQL text without interpreting execution order.
 const rpcNames = readerTargets(readerSource).filter(([method]) => method === 'rpc').map(([, name]) => name);
 const rpcDeclarations = paths => {
   const declarations = Object.fromEntries(rpcNames.map(name => [name, []]));
   for (const path of [...new Set(paths)].sort()) {
     const sql = custodyGit(['show', commit + ':' + path]);
     for (const [, name] of sql.matchAll(/^[ \t]*create\s+(?:or\s+replace\s+)?function\s+public\.([a-z_0-9]+)\s*\(/gim)) {
       const normalized = name.toLowerCase();
       if (Object.hasOwn(declarations, normalized)) declarations[normalized].push(path);
     }
   }
   return declarations;
 };
 const stage1 = 'sql/candidates/20261104_npc_player_safe_profile_rls_v1.sql';
 const stage2 = 'sql/candidates/20261104_npc_gm_dossier_column_acl_stage2.sql';
 const stage3 = 'sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql';
 const readerSqlInputs = [...forgeFiles, ...fileArguments, ...targets, ...nestedTargets];
 const expectedDeclarations = {
   can_edit_creator_backstory_v1: [stage3],
   get_character_editor_narrative_v1: [stage2],
   get_npc_dossier_admin_v1: [stage2],
   get_npc_profile_visible_v1: [stage3, stage1],
   is_admin: [],
 };
 assert.deepEqual(rpcDeclarations(readerSqlInputs), expectedDeclarations);
 assert.throws(() => assert.deepEqual(rpcDeclarations(readerSqlInputs.filter(path => path !== stage2)),
   expectedDeclarations), { code: 'ERR_ASSERTION' });
 console.log('Pinned NPC reader: four RPC names matched to SQL declarations; is_admin unresolved in scanned inputs');
 const bootstrapPath = 'scripts/fixtures/c33_forge_privacy_original_policy_join_pg17.sql';
 const bootstrapCommand = 'psql -X -v ON_ERROR_STOP=1 ' + '-f ' + bootstrapPath;
 const verifyBootstrapOrder = source => {
   const lines = source.replace(/\\\r?\n[ \t]*/g, '').split(/\r?\n/).map(line => line.trim());
   const bootstrap = lines.indexOf(bootstrapCommand);
   assert.ok(bootstrap >= 0, 'Missing pinned SQL bootstrap command');
   assert.deepEqual(lines.slice(bootstrap + 1, bootstrap + 3), runners.map(([path]) => 'node ' + path));
 };
 verifyBootstrapOrder(workflow);
 assert.throws(() => verifyBootstrapOrder(workflow.replace('-f ' + bootstrapPath, '-f synthetic.sql')),
   /Missing pinned SQL bootstrap command/);
 const bootstrapSql = custodyGit(['show', commit + ':' + bootstrapPath]);
 assert.equal(sha(bootstrapSql), '12612c4acbe861817037e1ab5a79ddb7c40a55e9');
 assert.deepEqual(rpcDeclarations([bootstrapPath]).is_admin, [bootstrapPath]);
 assert.match(bootstrapSql, /^[ \t]*create\s+or\s+replace\s+function\s+public\.is_admin\(uid uuid default null\)/im);
 console.log('Pinned NPC reader: is_admin declaration matched in the preceding workflow bootstrap');
 const bootstrapInclude = 'scripts/fixtures/p1_3_npc_visible_sheet_original_functions_pg17.sql';
 const bootstrapEdges = collectIncludes([bootstrapPath]);
 assert.deepEqual(bootstrapEdges, [{ from: bootstrapPath, target: bootstrapInclude }]);
 const bootstrapTargets = bindIncludeTargets(bootstrapEdges);
 assert.equal(sha(custodyGit(['show', commit + ':' + bootstrapInclude])), '9c479d3f044268f73da3a5515d229096ce03f94a');
 assert.deepEqual(collectIncludes(bootstrapTargets), [], 'Unexpected nested bootstrap includes');
 console.log('Pinned workflow bootstrap: one Git-backed standalone include and no nested includes');
 const replayPath = 'scripts/integration/c34/fixtures/forge_creation_replay_local_auth_pr351_pg17.sql';
 assert.ok(commands.includes('-f ' + replayPath));
 assert.equal(sha(custodyGit(['show', commit + ':' + replayPath])), 'aa701c679712475cd4f04d4e0a01fedc4616bafa');
 const replayIncludes = [
   ['scripts/fixtures/forge_creator_trigger_original_stage3_pg17.sql', 'e31fff4ee3641cbf5388950d486ca5bf50bd2c96'],
   ['scripts/fixtures/forge_creation_original_functions_pg17.sql', '6c64683e14ee148daf5c874a7e6e3c7ff606138c'],
 ];
 const replayEdges = collectIncludes([replayPath]);
 assert.deepEqual(replayEdges, replayIncludes.map(([target]) => ({ from: replayPath, target })));
 const replayTargets = bindIncludeTargets(replayEdges);
 for (const [path, blob] of replayIncludes) {
   assert.equal(sha(custodyGit(['show', commit + ':' + path])), blob, path);
 }
 assert.deepEqual(collectIncludes(replayTargets), [], 'Unexpected nested Forge replay includes');
 console.log('Pinned Forge replay bootstrap: two Git-backed standalone includes and no nested includes');

 const projectDir = '$RUNNER_TEMP/c34-original-joint';
 const generatedEnv = '$RUNNER_TEMP/c34-local-env';
 const envProducer = '(cd "' + projectDir + '" && npx --yes supabase@2.120.0 status -o env) > "' + generatedEnv + '"';
 const envConsumer = 'source "' + generatedEnv + '"';
 const verifyGeneratedSetup = lines => {
   const config = lines.indexOf('cat > "' + projectDir + '/supabase/config.toml" <<\'TOML\'');
   assert.ok(config >= 0, 'Missing generated config writer');
   const start = lines.indexOf('cd "' + projectDir + '"', config + 1);
   assert.ok(start > config && lines[start + 1]?.startsWith('npx --yes supabase@2.120.0 start '),
     'Missing CLI startup in the generated config project');
   const replay = lines.indexOf('-f ' + replayPath, start + 1);
   assert.ok(replay > start, 'Missing Forge replay bootstrap');
   assert.deepEqual(lines.slice(start + 1, replay).filter(line => line.includes(generatedEnv)),
     [envProducer, envConsumer]);
 };
 verifyGeneratedSetup(commands);
 assert.throws(() => verifyGeneratedSetup(commands.map(line => line === envConsumer ? 'source "$RUNNER_TEMP/other"' : line)),
   { code: 'ERR_ASSERTION' });
 assert.throws(() => verifyGeneratedSetup(commands.map(line => {
   if (line === envProducer) return envConsumer;
   if (line === envConsumer) return envProducer;
   return line;
 })), { code: 'ERR_ASSERTION' });
 console.log('Pinned local setup: generated config and environment file relationships verified');
 const verifyRunnerExports = lines => {
   const sourced = lines.indexOf(envConsumer);
   const replay = lines.indexOf('-f ' + replayPath);
   assert.ok(sourced >= 0 && replay > sourced);
   const setup = lines.slice(sourced + 1, replay);
   for (const [source, prefix] of [[forgeSource, 'DNDNEXT_I1C'], [runnerSource, 'DNDNEXT_C34']]) {
     assert.match(source, /^const env = process\.env;$/m);
     const names = [...new Set([...source.matchAll(/\benv\.(DNDNEXT_[A-Z0-9_]+)/g)].map(match => match[1]))].sort();
     assert.deepEqual(names, [prefix + '_LOCAL_ANON_KEY', prefix + '_LOCAL_URL']);
     assert.deepEqual(setup.filter(line => line.startsWith('export ' + prefix + '_')), [
       "export " + prefix + "_LOCAL_URL='http://127.0.0.1:54321'",
       'export ' + prefix + '_LOCAL_ANON_KEY="$ANON_KEY"',
     ]);
   }
 };
 verifyRunnerExports(commands);
 assert.throws(() => verifyRunnerExports(commands.map(line =>
   line.startsWith('export DNDNEXT_C34_LOCAL_ANON_KEY=') ? line.replace('$ANON_KEY', '$OTHER_KEY') : line)),
 { code: 'ERR_ASSERTION' });
 console.log('Pinned local setup: both runner key aliases trace to ANON_KEY; URLs are literal loopback values');

 const postgresGuards = { PGHOST: '127.0.0.1', PGPORT: '54322', PGDATABASE: 'postgres', PGUSER: 'postgres' };
 const confirmationValue = 'DISPOSABLE_LOCAL_GOTRUE_PG17_ONLY';
 const confirmationKeys = ['DNDNEXT_I1C_LOCAL_CONFIRM', 'DNDNEXT_C34_LOCAL_CONFIRM'];
 const jobGuards = { ...postgresGuards, ...Object.fromEntries(confirmationKeys.map(key => [key, confirmationValue])) };
 const verifyJobDeclarations = source => {
   const jobEnv = /^  signed-real-original-research:\r?\n[\s\S]*?^    env:\r?\n([\s\S]*?)^    steps:/m.exec(source);
   assert.ok(jobEnv, 'Missing signed job environment');
   for (const [key, value] of Object.entries(jobGuards)) {
     const declarations = jobEnv[1].split(/\r?\n/).filter(line => line.startsWith('      ' + key + ':'));
     assert.deepEqual(declarations, ['      ' + key + ': ' + (/^\d/.test(value) ? "'" + value + "'" : value)]);
   }
 };
 verifyJobDeclarations(workflow);
 assert.throws(() => verifyJobDeclarations(workflow.replace("PGPORT: '54322'", "PGPORT: '54323'")),
   { code: 'ERR_ASSERTION' });
 assert.throws(() => verifyJobDeclarations(workflow.replace(
   confirmationKeys[0] + ': ' + confirmationValue, confirmationKeys[0] + ': OTHER_VALUE')),
 { code: 'ERR_ASSERTION' });
 for (const [index, source] of [forgeSource, runnerSource].entries()) {
   const guard = /Object\.entries\(\{([\s\S]*?)\}\)\) assert\.equal\(env\[key\],value,/.exec(source);
   assert.ok(guard, 'Missing runner environment assertion');
   const entries = Object.fromEntries([...guard[1].matchAll(/\b(PG[A-Z]+):"([^"]+)"/g)]
     .map(([, key, value]) => [key, value]));
   if (source === forgeSource) {
     assert.match(source, /^assert\.equal\(env\.PGUSER,"postgres"\);$/m);
     entries.PGUSER = 'postgres';
   }
   assert.deepEqual(entries, postgresGuards);
   const confirmations = [...guard[1].matchAll(/\b(DNDNEXT_[A-Z0-9_]+_LOCAL_CONFIRM):"([^"]+)"/g)]
     .map(([, key, value]) => [key, value]);
   assert.deepEqual(confirmations, [[confirmationKeys[index], confirmationValue]]);
 }
 console.log('Pinned runners: four PostgreSQL guards and both disposable confirmations agree with signed job declarations');
 const verifyGeneratedDbConfig = lines => {
   const writer = lines.indexOf('cat > "' + projectDir + '/supabase/config.toml" <<\'TOML\'');
   const end = lines.indexOf('TOML', writer + 1);
   assert.ok(writer >= 0 && end > writer, 'Missing generated TOML block');
   const toml = lines.slice(writer + 1, end);
   assert.equal(toml.filter(line => line === '[db]').length, 1);
   const db = toml.slice(toml.indexOf('[db]') + 1).join('\n').split(/^\[/m)[0].trim().split('\n');
   assert.deepEqual(db, ['port = ' + postgresGuards.PGPORT, 'major_version = 17']);
 };
 verifyGeneratedDbConfig(commands);
 for (const [original, changed] of [['port = 54322', 'port = 54323'], ['major_version = 17', 'major_version = 16']]) {
   assert.throws(() => verifyGeneratedDbConfig(commands.map(line => line === original ? changed : line)),
     { code: 'ERR_ASSERTION' });
 }
 console.log('Pinned generated Supabase database config: guarded PostgreSQL port and major version 17 verified');

 console.log('Pinned joint runner: 29 literal SQL file arguments bound to Git tree entries; transitive inputs unresolved');
 // This is a source assertion about the pinned runner, never a psql invocation.
 const inputLines = source => source.split(/\r?\n/).filter(line => /\binput\s*:/.test(line));
 const transactionInput = String.raw`  env,input:"BEGIN;\n"+statement+"\nCOMMIT;\n",encoding:"utf8",timeout:35000`;
 assert.deepEqual(inputLines(runnerSource), [transactionInput]);
 assert.match(runnerSource, /function t15RejectedTransaction\(statement,rx\)\{\n const out=spawnSync\("psql",\["-X","-v","ON_ERROR_STOP=1","-qAt"\],\{\n/);
 const transactionCalls = [...runnerSource.matchAll(/^t15RejectedTransaction\(\n([\s\S]*?)\n \/[^\n]+\/\);$/gm)];
 assert.equal(transactionCalls.length, 2);
 // The reviewed call sites build the statement from literals and the runtime character ID.
 const inlineStatement = line =>
   /^ "(?:[^"\\]|\\.)*"(?:\+quote\(t15TenMade\.data\)\+";"(?:,)?|\+quote\(t15TenMade\.data\)\+|\+)$/.test(line);
 for (const [, statement] of transactionCalls) {
   assert.ok(statement.split('\n').every(inlineStatement));
 }
 assert.equal(inlineStatement(' readFileSync("synthetic.sql","utf8"),'), false);
 console.log('Pinned joint runner: one explicit stdin binding, two inline transaction call sites');
 const disposition = assessResearchCompletion({ candidateDependencyClosure: false });
 assert.equal(disposition.recommendation, 'full');
 assert.equal(disposition.bypassAuthorized, false);
 console.log('Pinned signed workflow: two direct Node runners call spawnSync; subprocess inputs remain unresolved');
}

 // Exercise the actual pinned joint validator in an isolated temporary checkout.
 // No SQL execution: the validator reads raw bytes and hashes them only.
{
 const {mkdtempSync,mkdirSync,writeFileSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');
 const {join,dirname}=await import('node:path');
 const {spawnSync}=await import('node:child_process');
 const commit='6e3195708340505aaa85a6b09b6e08e3c88249f0';
 const validator=observedSourceRoots[1];
 const dir=mkdtempSync(join(tmpdir(),'c34-joint-reader-'));
 try {
   for(const pin of [validator,...jointDeclaredPins]){
     const result=spawnSync('git',['show',commit+':'+pin.path],{maxBuffer:32*1024*1024});
     assert.equal(result.status,0);
     const bytes=result.stdout;
     const hash=spawnSync('git',['hash-object','--stdin'],{input:bytes});
     assert.equal(hash.status,0);
     assert.equal(hash.stdout.toString().trim(),pin.blob);
     const target=join(dir,pin.path);
     mkdirSync(dirname(target),{recursive:true});
     writeFileSync(target,bytes);
   }
   const run=(args=[])=>spawnSync(process.execPath,[join(dir,validator.path),...args],{cwd:tmpdir(),encoding:'utf8'});
   const positive=run();
   assert.equal(positive.status,0,positive.stderr);
   assert.ok(positive.stdout.includes('PASS C34-S02: '+jointDeclaredPins.length+' '));
   const contract = custodyGit(['show', commit + ':scripts/integration/c34/test_source_contract.mjs']);
   assert.equal(sha(contract), '331eb7a997294a1b6761e64b896553bdba7172ec');
   assert.match(contract, /verifyOriginalJointDependencies\(\(file\)=>\{\s*const original=fs\.readFileSync\(path\.join\(root,file\)\)/);
   const { readFileSync } = await import('node:fs');
   const { pathToFileURL } = await import('node:url');
   const { verifyOriginalJointDependencies } = await import(pathToFileURL(join(dir, validator.path)).href);
   const reads = [];
   const read = file => {
     reads.push(file);
     assert.ok(jointDeclaredPins.some(pin => pin.path === file), 'Unpinned joint fixture read: ' + file);
     return readFileSync(join(dir, file));
   };
   const expectedPaths = jointDeclaredPins.map(pin => pin.path);
   assert.deepEqual(verifyOriginalJointDependencies(read), verifyOriginalJointDependencies());
   assert.deepEqual(reads, expectedPaths);
   for (const expectedTrace of [expectedPaths.slice(0, 1), expectedPaths]) {
     reads.length = 0;
     const driftPath = expectedTrace.at(-1);
     assert.throws(() => verifyOriginalJointDependencies(file => {
       const input = read(file);
       return file === driftPath ? Buffer.concat([input, Buffer.from('-- changed\n')]) : input;
     }), error => error.message.split('\n', 1)[0] === 'C34 signed fixture/source drift: ' + driftPath);
     assert.deepEqual(reads, expectedTrace);
   }
   console.log('Pinned joint validator matched both readers across ' + expectedPaths.length +
     ' paths and rejected first and final input drift at the expected read');
   const nonBufferPath = expectedPaths[1];
   reads.length = 0;
   assert.throws(() => verifyOriginalJointDependencies(file => {
     const input = read(file);
     return file === nonBufferPath ? Uint8Array.from(input) : input;
   }), { code: 'ERR_ASSERTION', message: 'C34 original source reader must retain raw bytes' });
   assert.deepEqual(reads, expectedPaths.slice(0, 2));
   console.log('Pinned joint validator rejected a byte-identical Uint8Array on the second read');
   assert.notEqual(run(['unexpected']).status,0);
   const target=join(dir,jointDeclaredPins[0].path);
   writeFileSync(target,'synthetic drift');
   assert.notEqual(run().status,0);
   rmSync(target);
   assert.notEqual(run().status,0);
   console.log('Pinned joint validator CLI: raw-byte positive, unexpected argument, drift and missing-file regressions; no runtime closure claim');
 } finally {rmSync(dir,{recursive:true,force:true});}
}

 // Pinned trigger audit: observe actual callback reads, not SQL execution.
 // The literal candidate inventory is a bounded allowlist, not a closure proof.
{
 const {mkdtempSync,mkdirSync,writeFileSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');
 const {join,dirname}=await import('node:path');
 const {pathToFileURL}=await import('node:url');
 const {spawnSync}=await import('node:child_process');
 const commit='6e3195708340505aaa85a6b09b6e08e3c88249f0';
 const validator=observedSourceRoots[2];
 const pins=[{"path":"docs/research/C34_ORIGINAL_31_TRIGGER_CENSUS_CAPTURE_2026-11-05.md","blob":"296e178fc951e261f48b6b9d63e48ee3012ee232"},{"path":"scripts/fixtures/c33_forge_original_levelup_cancel_local_pg17.sql","blob":"354ad33e1d86881244c48d090317e1906e3ed671"},{"path":"scripts/fixtures/c33_forge_original_mog_guard_local_pg17.sql","blob":"53bd80d36e94d3ac0f97d02d16a85881bdcf6b15"},{"path":"scripts/fixtures/c33_forge_original_sprite_guard_local_pg17.sql","blob":"d2f925129d198a443f1cea29d73ea56bff8b7a76"},{"path":"scripts/fixtures/forge_feat_materializer_local_auth_extension_pg17.sql","blob":"e6d574baa68dea6ad93f997941b3f062a234ff98"},{"path":"scripts/fixtures/forge_high_risk_original_progression_triggers_pg17.sql","blob":"9da41b637b077ce5ab3f80e6308e0ca9b91fd002"},{"path":"scripts/fixtures/forge_materializer_local_auth_extension_pg17.sql","blob":"dad4f97a1a9ba8a2ed99b8ba8b6ac6cdd534103e"},{"path":"scripts/fixtures/forge_nested_choices_original_pg17.sql","blob":"6eb50c0d0bd63da6ffd5d20c0e2fa09b8dcbf17a"},{"path":"scripts/fixtures/forge_progression_authority_local_auth_extension_pg17.sql","blob":"413a82dc3c1913cb5f71c28531d31e19da89e02d"},{"path":"scripts/fixtures/forge_starting_spells_local_auth_pg17.sql","blob":"4b6eeecdbfba49cca5a74c26e2f88b6d83123897"},{"path":"scripts/fixtures/forge_starting_spells_original_pg17.sql","blob":"d56ed5ea44289bbb20720c1323f9b22f362b31c5"},{"path":"scripts/fixtures/forge_wizard_starting_spells_local_auth_pg17.sql","blob":"bbf8cece98f46b1008d8e2ff79650647f89a5e20"},{"path":"scripts/integration/c34/c34_artificer_option_a_character_scoped_projection_candidate_pg17.sql","blob":"43eb13a2fd7e1d08b9003926f54eec44e9b7c60d"},{"path":"scripts/integration/c34/c34_artificer_source_plan_catalog_specimen_pg17.sql","blob":"2698f9634db2e6a34cbb9837c3ae4cbf231c3340"},{"path":"scripts/integration/c34/c34_five_original_sheet_character_triggers_pg17.sql","blob":"e58e81c096757a20343233638c4482d9e07ec97c"},{"path":"scripts/integration/c34/c34_inventory_original_policy_baseline_pg17.sql","blob":"ce1d51134c2dfaf8c071759d3f2da3b8feecd3a0"},{"path":"scripts/integration/c34/c34_khoravar_option_a_character_scoped_projection_candidate_pg17.sql","blob":"d4a9873aff53af79f16aaa54e75e158575480301"},{"path":"scripts/integration/c34/c34_khoravar_source_skill_tool_specimen_pg17.sql","blob":"f995e0f142bd71572001b7b7c2ed5d85aa0c6134"},{"path":"scripts/integration/c34/c34_original_artificer_plans_with_legacy_mirror_pg17.sql","blob":"eb6ae204f6c115ced594e63dbae3d939e5d6cd1a"},{"path":"scripts/integration/c34/c34_original_battle_master_pair_pg17.sql","blob":"c89b318d1c385e74ef7f74b1c23f50a746af52fc"},{"path":"scripts/integration/c34/c34_original_deferred_progression_authority_pg17.sql","blob":"32101fe64c47730ccdad1cfa85ae2842c6cfd578"},{"path":"scripts/integration/c34/c34_original_eladrin_season_pg17.sql","blob":"9cfb0450eef3dade90b4df51be3cbd2eea051fb2"},{"path":"scripts/integration/c34/c34_original_fighter_subclass_choice_pg17.sql","blob":"a0d4aa8cf4b71cd6f70725bc1e579f6626d326f6"},{"path":"scripts/integration/c34/c34_original_khoravar_skill_with_legacy_mirror_pg17.sql","blob":"2d09610c87398d0324efbf18da491ca9b6283cd5"},{"path":"scripts/integration/c34/c34_original_nested_choice_dependency_pg17.sql","blob":"308c539c4fb90fdb52cb93d6a79c432bdad409b2"},{"path":"scripts/integration/c34/c34_original_source_magic_materializer_pg17.sql","blob":"320605bfabe634287603a1cb341859b884b1621b"},{"path":"scripts/integration/c34/c34_original_species_replaceable_cantrip_pg17.sql","blob":"97a5130812af079c79fec1505d6c3381f79062db"},{"path":"scripts/integration/c34/c34_original_starting_magic_exactness_pg17.sql","blob":"cf2e5c7189cca27f1e43f90d0f003dcc21e27e43"},{"path":"scripts/integration/c34/c34_original_starting_spells_joint_pg17.sql","blob":"559125f9eacc0c048f01c6b996df365a3c2af4fe"},{"path":"scripts/integration/c34/c34_original_warlock_acquisition_three_triggers_pg17.sql","blob":"40e7bb0e44912306bd30d34fd546d67936e75200"},{"path":"scripts/integration/c34/c34_original_wizard_finalizer_with_legacy_mirror_pg17.sql","blob":"4657223db4dab6b8c078944b20bebfec2a4b3d3e"},{"path":"scripts/integration/c34/c34_source_magic_astral_elf_specimen_pg17.sql","blob":"b62f68c93a2daf67fcd23faf7dd8ba5f143c8e9a"},{"path":"scripts/integration/c34/c34_species_replaceable_cantrip_source_specimen_pg17.sql","blob":"d95a0a34ea9ed827b02de31880defad82cdce1fb"},{"path":"scripts/integration/c34/c34_warlock_source_and_original_two_guards_pg17.sql","blob":"6cfcf70aa601cf1445ace65de0a54bb3ee0ccef0"},{"path":"scripts/integration/c34/c34_wizard_option_a_character_scoped_signature_candidate_pg17.sql","blob":"5dd9e87bf281bda31e1d0d38ef1d8f4b0cfa1c21"},{"path":"scripts/integration/c34/c34_wizard_source_savant_signature_specimen_pg17.sql","blob":"8750730e2cda5ab2b784844d13296a19d7a3d8ee"},{"path":"scripts/integration/c34/sources/07_i1i_original_eladrin_season_pg17.sql","blob":"323ef20258d8b3a7c7bc96e0b1d279ba755fcce5"},{"path":"scripts/integration/c34/sources/08_i1j_original_khoravar_skill_pg17.sql","blob":"d84d149b5bc4ef0e62f69a048ab77620f472a94a"},{"path":"scripts/integration/c34/sources/09_i1f_original_battle_master_functions_pg17.sql","blob":"fbda236e3c1b96ef9a93c44f0a2f99a6cd77adf9"},{"path":"scripts/integration/c34/sources/10_i1f_original_battle_master_setup_pg17.sql","blob":"c5ae0b31605d9374b295eee01eefdda0718afb80"},{"path":"scripts/integration/c34/sources/11_i1e_original_wizard_functions_pg17.sql","blob":"c0322578db9e848b20a476b32681c07e316f0870"},{"path":"scripts/integration/c34/sources/12_i1e_original_wizard_setup_pg17.sql","blob":"0b833150367ce01297acf82d750de3f01be66044"},{"path":"scripts/integration/c34/sources/13_i1l_original_artificer_plans_pg17.sql","blob":"975d92fa5fef8f77e4fb690921ebba84113dfa41"},{"path":"scripts/integration/c34/sources/14_i1g_original_warlock_functions_pg17.sql","blob":"7a1cb66a17552b11e52c391563d0cf5aba52829a"},{"path":"scripts/integration/c34/sources/15_i1g_original_warlock_acquisition_pg17.sql","blob":"7ec34da724bb22ed5d299ff27a5e07e0f0373180"},{"path":"scripts/integration/c34/sources/16_i1g_original_warlock_safeguard_triggers_pg17.sql","blob":"90fd7a3f7dc81fd146605de131747755312b4aa9"},{"path":"scripts/integration/c34/sources/17_i1h_original_warlock_joint_install_pg17.sql","blob":"c8c22cafa567f986d8049060d02e687fd040601e"},{"path":"sql/20260808_44_runtime_feature_choices_spell_mastery.sql","blob":"0d9ec7d003eca7589cce2f77f09f71432f7d8961"},{"path":"sql/20260809_67_species_replaceable_cantrip_runtime.sql","blob":"3116cb96d9d812d4540ff8210c24e0a0af0cbd30"},{"path":"sql/candidates/20261104_gm_vs_player_backstory_secrets_stage3.sql","blob":"01e48823ac3a46aa5880e98200e97c2595501ce7"},{"path":"sql/candidates/20261105_forge_progression_verified_creator_seed_v1.sql","blob":"ecddcd514917a4d379d14b02477dfb41dbf44f29"}];
 const bytes=new Map();
 for(const pin of [validator,...pins]){
   const r=spawnSync('git',['show',commit+':'+pin.path],{maxBuffer:32*1024*1024});
   assert.equal(r.status,0);
   const h=spawnSync('git',['hash-object','--stdin'],{input:r.stdout});
   assert.equal(h.status,0);
   assert.equal(h.stdout.toString().trim(),pin.blob);
   bytes.set(pin.path,r.stdout);
 }
 const dir=mkdtempSync(join(tmpdir(),'c34-trigger-reader-'));
 try{
   const target=join(dir,validator.path);
   mkdirSync(dirname(target),{recursive:true});
   writeFileSync(target,bytes.get(validator.path));
   const {auditTriggerCoverage}=await import(pathToFileURL(target).href);
   const seen=new Set();
   const baselineReads = [];
   const read=file=>{
     baselineReads.push(file);
     assert.ok(pins.some(p=>p.path===file),'Unresolved trigger audit read: '+file);
     seen.add(file);
     return Buffer.from(bytes.get(file));
   };
   const result=auditTriggerCoverage(read);
   assert.equal(result.stagedOriginalCount,29);
   assert.equal(result.originalMissingCount,2);
   assert.equal(result.assurance,'SOURCE_DDL_ONLY_NOT_ALL_BRANCHES_TESTED');
   assert.ok(seen.size>23);
   const declaredPaths = pins.map(pin => pin.path);
   assert.equal(new Set(declaredPaths).size, declaredPaths.length);
   const unexercised = declaredPaths.filter(file => !seen.has(file)).sort();
   assert.deepEqual(unexercised, [], 'Declared trigger-audit inputs without an observed read');
   assert.equal(seen.size, declaredPaths.length);
   console.log('Pinned trigger audit exercised all ' + declaredPaths.length + ' declared callback inputs');
   const treeRows = custodyGit(['--literal-pathspecs','ls-tree','-r','-z',commit,'--',...seen]);
   const observedPins = [...seen].map(file => {
     const pin = pins.find(entry => entry.path === file);
     return '100644 blob ' + pin.blob + '\t' + file;
   });
   assert.deepEqual(treeRows.split('\0').filter(Boolean).sort(), observedPins.sort());
   const censusInput = 'docs/research/C34_ORIGINAL_31_TRIGGER_CENSUS_CAPTURE_2026-11-05.md';
   const failureReads = [];
   assert.throws(() => auditTriggerCoverage(file => {
     failureReads.push(file);
     const input = bytes.get(file);
     assert.ok(input, 'Unpinned failure-path read: ' + file);
     return file === censusInput
       ? Buffer.concat([input, Buffer.from('\n-- tampered\n')])
       : Buffer.from(input);
   }), /original 31-trigger census blob drift/);
   assert.deepEqual(failureReads, [censusInput]);
   console.log('Pinned trigger audit rejected census byte drift after exactly one read');
   const laterInput = 'scripts/integration/c34/sources/14_i1g_original_warlock_functions_pg17.sql';
   const laterReads = [];
   assert.throws(() => auditTriggerCoverage(file => {
     laterReads.push(file);
     const input = bytes.get(file);
     assert.ok(input, 'Unpinned failure-path read: ' + file);
     return file === laterInput
       ? Buffer.concat([input, Buffer.from('\n-- tampered\n')])
       : Buffer.from(input);
   }), /T18 original held Warlock source drift/);
   const failureIndex = baselineReads.indexOf(laterInput);
   assert.ok(failureIndex > 0 && failureIndex < baselineReads.length - 1);
   assert.deepEqual(laterReads, baselineReads.slice(0, failureIndex + 1));
   // Mirror the pinned C34-T2-N02 byte-only fixture.
   const reducedReads = [];
   const reducedCoverage = auditTriggerCoverage(file => {
     reducedReads.push(file);
     const input = bytes.get(file);
     assert.ok(input, 'Unpinned reduced-coverage read: ' + file);
     if (file !== 'scripts/integration/c34/c34_five_original_sheet_character_triggers_pg17.sql') {
       return Buffer.from(input);
     }
     const source = input.toString('utf8');
     const start = source.indexOf('CREATE TRIGGER characters_guard_player_tags_v1\n');
     const tail = 'EXECUTE FUNCTION private.guard_player_character_tag_update_v1();';
     const end = source.indexOf(tail, start);
     assert.ok(start >= 0 && end > start);
     return Buffer.from(source.slice(0, start) + '\n' + source.slice(end + tail.length));
   });
   assert.equal(reducedCoverage.stagedOriginalCount, 28);
   assert.equal(reducedCoverage.originalMissingCount, 3);
   assert.deepEqual(reducedReads, baselineReads);
   console.log('Pinned trigger audit returned reduced coverage with the same ' + reducedReads.length + ' reads');
   console.log('Pinned trigger audit late drift stopped after ' + laterReads.length +
     ' of ' + baselineReads.length + ' baseline reads');
   const omittedPath = seen.values().next().value;
   const available = new Map(bytes);
   available.delete(omittedPath);
   assert.throws(() => auditTriggerCoverage(file => {
     assert.ok(available.has(file), 'Missing observed read: ' + file);
     return Buffer.from(available.get(file));
   }), { message: 'Missing observed read: ' + omittedPath });
   console.log('Pinned trigger audit: Git bound ' + seen.size + ' observed reads; removing one stops the audit');
   for (const file of seen) {
     const input = join(dir, file);
     mkdirSync(dirname(input), { recursive: true });
     writeFileSync(input, bytes.get(file));
   }
   assert.deepEqual(auditTriggerCoverage(), result);
   const { readFileSync } = await import('node:fs');
   const workflow = readFileSync(new URL('./fixtures/c34-current-signed-workflow.yml.txt', import.meta.url), 'utf8');
   assert.equal(sha(workflow), signedBlob);
   const references = workflow.split(/\r?\n/).filter(line => line.includes('verify_original_trigger_coverage.mjs'));
   assert.deepEqual(references.map(line => line.trim()), ['node ' + validator.path]);
   const cli = spawnSync(process.execPath, [validator.path], {
     cwd: dir, encoding: 'utf8', timeout: 10000,
   });
   assert.ifError(cli.error);
   assert.equal(cli.status, 0, cli.stderr);
   assert.match(cli.stdout, /^PASS C34-31CENSUS T18: 29\/31 original trigger DDL /);
   console.log('Pinned signed workflow trigger-audit command passed in the isolated 51-input fixture');
   const sourceContractPath = 'scripts/integration/c34/test_source_contract.mjs';
   const sourceContract = custodyGit(['show', commit + ':' + sourceContractPath]);
   assert.equal(sha(sourceContract), '331eb7a997294a1b6761e64b896553bdba7172ec');
   const sourceWorkflow = custodyGit(['show', commit + ':.github/workflows/validate-c34-joint-source-research.yml']);
   assert.equal(sha(sourceWorkflow), '2965927e265e27e973b4e9d9e39d189c3bb3a512');
   const testCommand = 'node --test ' + sourceContractPath;
   assert.ok(workflow.split(/\r?\n/).some(line => line.trim() === testCommand));
   assert.ok(sourceWorkflow.split(/\r?\n/).some(line => line.trim() === 'run: ' + testCommand));
   assert.match(sourceContract, /^import \{ auditTriggerCoverage \} from "\.\/verify_original_trigger_coverage\.mjs";$/m);
   assert.match(sourceContract, /\bauditTriggerCoverage\(\)/);
   assert.match(sourceContract, /\bauditTriggerCoverage\(\w+=>\{/);
   // Source inventory for the exact pinned blob. Callback execution may stop early.
   const callbackStarts = [...sourceContract.matchAll(/\bauditTriggerCoverage\(\w+=>\{/g)];
   const callbackBodies = [...sourceContract.matchAll(/\bauditTriggerCoverage\((\w+)=>\{([\s\S]*?)^\s*\}\)/gm)];
   assert.equal(callbackBodies.length, callbackStarts.length);
   assert.equal(callbackBodies.length, 57);
   for (const [, parameter, body] of callbackBodies) {
     const reads = [...body.matchAll(/\bfs\.readFileSync\(path\.join\(root,\s*(\w+)\)\)/g)];
     assert.equal([...body.matchAll(/\breadFileSync\b/g)].length, 1);
     assert.deepEqual(reads.map(read => read[1]), [parameter]);
   }
   console.log('Pinned source contract: 57 injected readers each read the audit-supplied path');
   console.log('Pinned signed and source workflows reach trigger audit through the source contract test with alternate readers');
   for (const file of seen) {
     const input = join(dir, file);
     rmSync(input);
     try {
       assert.throws(() => auditTriggerCoverage(), { code: 'ENOENT', path: input });
     } finally {
       writeFileSync(input, bytes.get(file));
     }
   }
   console.log('Pinned trigger audit default reader matched the callback result and required all ' +
     seen.size + ' observed inputs');
   // Consolidate candidate identities without promoting observed reads to closure.
   const groups=[defaultReaderPins,jointDeclaredPins,pins,observedSourceRoots];
   function consolidate(groups){
     const merged=new Map();
     for(const group of groups) for(const pin of group){
       if(typeof pin.path!=='string'||!pin.path||pin.path.includes('\\')||
          pin.path.split('/').some(p=>!p||p==='.'||p==='..')||
          !/^[0-9a-f]{40}$/.test(pin.blob)||/^0+$/.test(pin.blob)) throw Error('invalid dependency pin');
       if(merged.has(pin.path)&&merged.get(pin.path)!==pin.blob) throw Error('conflicting dependency identity');
       merged.set(pin.path,pin.blob);
     }
     return [...merged].sort(([a],[b])=>a<b?-1:a>b?1:0);
   }
   const merged=consolidate(groups);
   assert.deepEqual(merged,consolidate([...groups].reverse()));
   assert.deepEqual(merged,consolidate([...groups,defaultReaderPins]));
   assert.throws(()=>consolidate([...groups,[{...pins[0],blob:'1'.repeat(40)}]]),/conflicting/);
   assert.throws(()=>consolidate([[{path:'../outside',blob:pins[0].blob}]]),/invalid/);
   const inventory=new Map(merged);
   for(const file of seen) assert.equal(inventory.get(file),pins.find(p=>p.path===file).blob);
   // Research-only candidate gate: observed reads are not exhaustive closure.
   function candidateRecommendation({expected, actual, unresolved, complete, trustedDiff, statusPreserved, changed}) {
     if (complete !== true || trustedDiff !== true || statusPreserved !== true ||
         !Array.isArray(unresolved) || unresolved.length !== 0 ||
         !(actual instanceof Map) || actual.size !== expected.size ||
         !Array.isArray(changed) || changed.length === 0) return 'full';
     for (const [path, blob] of expected) if (actual.get(path) !== blob) return 'full';
     // Only an explicitly reviewed synthetic documentation candidate is modeled here.
     if (changed.some(path => path !== 'docs/synthetic-candidate.md' || expected.has(path))) return 'full';
     return 'lightweight-candidate';
   }
   const syntheticEvidence={expected:inventory,actual:new Map(inventory),unresolved:[],
     complete:true,trustedDiff:true,statusPreserved:true,changed:['docs/synthetic-candidate.md']};
   assert.equal(candidateRecommendation(syntheticEvidence),'lightweight-candidate');
   for (const override of [
     {complete:false},{trustedDiff:false},{statusPreserved:false},
     {unresolved:['dynamic-reader']},{unresolved:undefined},
     {actual:new Map(merged.slice(1))},
     {actual:new Map([...merged,[merged[0][0],'1'.repeat(40)]])},
     {changed:[pins[0].path]},{changed:[]},{changed:['docs/unknown.md']}
   ]) assert.equal(candidateRecommendation({...syntheticEvidence,...override}),'full');
   // Actual evidence still has unresolved runtime inputs and unknown required status.
   assert.equal(candidateRecommendation({...syntheticEvidence,complete:false,
     unresolved:['injected-reader','runtime-inputs'],statusPreserved:false}),'full');
   console.log('Candidate evidence gate: synthetic positive and fail-closed negatives; no bypass authorization');
   console.log('Consolidated candidate inventory: '+merged.length+' unique paths; observed trigger reads: '+seen.size+'; closure unresolved');

   for(const missing of seen){
     assert.throws(()=>auditTriggerCoverage(file=>{
       if(file===missing)throw Error('missing synthetic dependency');
       return read(file);
     }),/missing synthetic dependency/);
   }
   assert.throws(()=>auditTriggerCoverage(file=>file.endsWith('.md')?Buffer.from('synthetic drift'):read(file)));
   console.log('Pinned trigger audit observed '+seen.size+' unique callback reads; runtime closure unresolved');
 }finally{rmSync(dir,{recursive:true,force:true});}
}

 // Synthetic event-diff envelope validation; not an authentication mechanism.
 // Only a separately authenticated collector may supply the expected endpoints.
 {
   const {strict: a}=await import('node:assert');
   function validateDiffEnvelope(event, receipt) {
     const sha=x=>typeof x==='string' && /^[0-9a-f]{40}$/.test(x) && !/^0+$/.test(x);
     if (!event || !receipt || event.kind!=='push' || event.forced!==false ||
         !sha(event.before) || !sha(event.after) || event.before===event.after ||
         receipt.base!==event.before || receipt.head!==event.after ||
         receipt.truncated!==false || receipt.complete!==true ||
         !Array.isArray(receipt.files) || receipt.files.length===0 ||
         receipt.files.length>=300 || receipt.total!==receipt.files.length) return false;
     const seen=new Set();
     for(const row of receipt.files) {
       if (!row || row.status!=='modified' || typeof row.path!=='string' ||
           row.path.includes(String.fromCharCode(92)) || /[\x00-\x1f\x7f]/.test(row.path) ||
           row.path.split('/').some(p=>!p||p==='.'||p==='..') ||
           seen.has(row.path) || Object.hasOwn(row,'previousPath')) return false;
       seen.add(row.path);
     }
     return true;
   }
   const event={kind:'push',forced:false,before:'1'.repeat(40),after:'2'.repeat(40)};
   const row={path:'docs/synthetic-candidate.md',status:'modified'};
   const receipt={base:event.before,head:event.after,truncated:false,complete:true,total:1,files:[row]};
   a.equal(validateDiffEnvelope(event,receipt),true);
   for(const bad of [{kind:'pull_request'},{forced:true},{forced:undefined},{before:'0'.repeat(40)},{after:event.before}])
     a.equal(validateDiffEnvelope({...event,...bad},receipt),false);
   for(const bad of [{base:'3'.repeat(40)},{head:'3'.repeat(40)},{truncated:true},{complete:false},
     {total:2},{files:[]},{files:[{...row,status:'renamed'}]},{files:[{...row,status:'removed'}]},
     {files:[{...row,previousPath:'old.md'}]},{files:[{...row,path:'../outside'}]},
     {files:[row,row],total:2},{files:Array.from({length:300},(_,i)=>({...row,path:'docs/'+i})),total:300}])
     a.equal(validateDiffEnvelope(event,{...receipt,...bad}),false);
   console.log('Synthetic push diff envelope: endpoint, completeness, cap and ambiguity checks; authentication and PR merge-base unresolved');
 }

 // Synthetic PR comparison identity model; not authenticated GitHub evidence.
 {
   function prComparisonMatches(event, receipt) {
     const sha=x=>typeof x==='string' && /^[0-9a-f]{40}$/.test(x) && !/^0+$/.test(x);
     return !!(event && receipt && event.kind==='pull_request' &&
       event.baseRepo==='bob8675309/DNDNEXT' && event.headRepo===event.baseRepo &&
       sha(event.base) && sha(event.head) && event.base!==event.head &&
       receipt.base===event.base && receipt.head===event.head &&
       receipt.complete===true && receipt.truncated===false &&
       Array.isArray(receipt.mergeBases) && receipt.mergeBases.length===1 &&
       sha(receipt.mergeBases[0]) && receipt.diffFrom===receipt.mergeBases[0] &&
       receipt.diffTo===event.head);
   }
   const event={kind:'pull_request',baseRepo:'bob8675309/DNDNEXT',
     headRepo:'bob8675309/DNDNEXT',base:'1'.repeat(40),head:'2'.repeat(40)};
   const ancestor='3'.repeat(40);
   const receipt={base:event.base,head:event.head,complete:true,truncated:false,
     mergeBases:[ancestor],diffFrom:ancestor,diffTo:event.head};
   assert.equal(prComparisonMatches(event,receipt),true);
   for(const bad of [{base:'4'.repeat(40)},{head:'4'.repeat(40)},
     {headRepo:'fork/DNDNEXT'},{kind:'push'},{base:'0'.repeat(40)}])
     assert.equal(prComparisonMatches({...event,...bad},receipt),false);
   for(const bad of [{base:ancestor},{head:ancestor},{complete:false},{truncated:true},
     {mergeBases:[]},{mergeBases:[ancestor,event.base]},{mergeBases:undefined},
     {diffFrom:event.base},{diffTo:event.base},{mergeBases:['0'.repeat(40)],diffFrom:'0'.repeat(40)}])
     assert.equal(prComparisonMatches(event,{...receipt,...bad}),false);
   console.log('Synthetic PR comparison identity checks; ancestry and provenance not proven');
 }


// Native Git ancestry experiment, exclusively against a disposable synthetic repository.
// This proves local graph behavior, not authenticated event provenance or dependency closure.
{
  const {execFileSync}=await import('node:child_process');
  const {mkdtempSync,rmSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const dir=mkdtempSync(join(tmpdir(),'c34-ancestry-'));
  const env={PATH:process.env.PATH,HOME:dir,GIT_CONFIG_NOSYSTEM:'1',
    GIT_CONFIG_GLOBAL:join(dir,'empty-config'),GIT_NO_REPLACE_OBJECTS:'1',
    GIT_AUTHOR_NAME:'Synthetic',GIT_AUTHOR_EMAIL:'synthetic@example.invalid',
    GIT_COMMITTER_NAME:'Synthetic',GIT_COMMITTER_EMAIL:'synthetic@example.invalid'};
  const git=(args,input)=>execFileSync('git',args,{cwd:dir,env,input,
    encoding:'utf8',timeout:10000,maxBuffer:65536,stdio:['pipe','pipe','pipe']}).trim();
  function uniqueMergeBase(base,head) {
    if (![base,head].every(x=>typeof x==='string' && /^[0-9a-f]{40}$/.test(x)) || base===head) return null;
    try {
      if(git(['rev-parse','--is-shallow-repository'])!=='false') return null;
      for(const id of [base,head]) if(git(['cat-file','-t',id])!=='commit') return null;
      const bases=git(['merge-base','--all',base,head]).split('\n');
      return bases.length===1 && /^[0-9a-f]{40}$/.test(bases[0]) ? bases[0] : null;
    } catch {return null;}
  }
  try {
    git(['init','--quiet','--object-format=sha1']);
    const tree=git(['mktree'],'');
    const commit=(name,parents=[])=>git(['commit-tree',tree,...parents.flatMap(p=>['-p',p]),'-m',name]);
    const root=commit('root'), left=commit('left',[root]), right=commit('right',[root]);
    const cross1=commit('cross one',[left,right]),cross2=commit('cross two',[right,left]);
    assert.equal(uniqueMergeBase(left,right),root);
    assert.equal(uniqueMergeBase(root,left),root);
    assert.equal(uniqueMergeBase(cross1,cross2),null);
    assert.equal(uniqueMergeBase(left,commit('unrelated')),null);
    assert.equal(uniqueMergeBase(left,'0'.repeat(40)),null);
    assert.equal(uniqueMergeBase(left,tree),null);
    assert.equal(uniqueMergeBase(left,'HEAD'),null);
    assert.equal(uniqueMergeBase(left,left),null);
    console.log('Native synthetic Git ancestry: 8 assertions; event provenance and closure unresolved');
  } finally {rmSync(dir,{recursive:true,force:true});}
}

 
// Bounded native diff experiment: only ordinary modified paths are candidates.
// No event authentication, dependency closure or bypass authority is inferred.
{
  const {execFileSync}=await import('node:child_process');
  const {mkdtempSync,rmSync,writeFileSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  function parseModifiedPaths(bytes) {
    if (!Buffer.isBuffer(bytes) || !bytes.length || bytes.length>65536 ||
        bytes[bytes.length-1]!==0) return null;
    let decoded;
    try { decoded=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes); }
    catch { return null; }
    const fields=decoded.slice(0,-1).split('\0');
    if(fields.length%2 || fields.length/2>=300) return null;
    const paths=new Set();
    for(let i=0;i<fields.length;i+=2){
      const p=fields[i+1];
      if(fields[i]!=='M' || /[\x00-\x1f\x7f\\]/.test(p) ||
         p.split('/').some(x=>!x||x==='.'||x==='..') || paths.has(p)) return null;
      paths.add(p);
    }
    return [...paths];
  }
  const dir=mkdtempSync(join(tmpdir(),'c34-diff-'));
  const env={PATH:process.env.PATH,HOME:dir,GIT_CONFIG_NOSYSTEM:'1',
    GIT_CONFIG_GLOBAL:join(dir,'empty-config'),GIT_NO_REPLACE_OBJECTS:'1',
    GIT_AUTHOR_NAME:'Synthetic',GIT_AUTHOR_EMAIL:'synthetic@example.invalid',
    GIT_COMMITTER_NAME:'Synthetic',GIT_COMMITTER_EMAIL:'synthetic@example.invalid'};
  const git=args=>execFileSync('git',args,{cwd:dir,env,timeout:10000,
    maxBuffer:65536,stdio:['pipe','pipe','pipe']});
  try {
    git(['init','--quiet','--object-format=sha1']);
    const file='candidate space.md';
    writeFileSync(join(dir,file),'before');
    git(['add','--',file]);git(['commit','-qm','base']);
    const base=git(['rev-parse','HEAD']).toString().trim();
    writeFileSync(join(dir,file),'after');
    git(['add','--',file]);git(['commit','-qm','head']);
    const head=git(['rev-parse','HEAD']).toString().trim();
    const mergeBase=git(['merge-base','--all',base,head]).toString().trim();
    assert.equal(mergeBase,base);
    const diff=(from,to)=>git(['diff','--name-status','-z','--no-renames',
      '--no-ext-diff','--no-textconv','--ignore-submodules=none',from,to,'--']);
    assert.deepEqual(parseModifiedPaths(diff(mergeBase,head)),[file]);
    git(['rm','--',file]);git(['commit','-qm','delete']);
    const deleted=git(['rev-parse','HEAD']).toString().trim();
    assert.equal(parseModifiedPaths(diff(head,deleted)),null);
    for(const bad of ['M\0x','M\0x\0M\0x\0','R100\0x\0y\0',
      'A\0x\0','T\0x\0','M\0../x\0','M\0x\nz\0','M\0\0','']){
      assert.equal(parseModifiedPaths(Buffer.from(bad)),null);
    }
    assert.equal(parseModifiedPaths(Buffer.from([77,0,255,0])),null);
    assert.equal(parseModifiedPaths(Buffer.from(Array.from({length:300},
      (_,i)=>'M\0docs/'+i+'\0').join(''))),null);
    console.log('Native synthetic diff: modified-path parsing and fail-closed ambiguity checks; no bypass authority');
  } finally {rmSync(dir,{recursive:true,force:true});}
}


// Raw tree-diff evidence: ordinary non-executable blobs only; no bypass authority.
{
  const {execFileSync}=await import('node:child_process');
  const {mkdtempSync,rmSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  function parseRawBlobChanges(bytes) {
    if (!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>65536||bytes.at(-1)!==0) return null;
    let s;
    try {s=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);} catch{return null;}
    const fields=s.slice(0,-1).split('\0');
    if(fields.length%2||fields.length/2>=300)return null;
    const rows=[],seen=new Set();
    for(let i=0;i<fields.length;i+=2){
      const m=/^:100644 100644 ([0-9a-f]{40}) ([0-9a-f]{40}) M$/.exec(fields[i]);
      const path=fields[i+1];
      if(!m||m[1]===m[2]||[m[1],m[2]].some(x=>/^0+$/.test(x))||
        /[\x00-\x1f\x7f\\]/.test(path)||path.split('/').some(x=>!x||x==='.'||x==='..')||seen.has(path))return null;
      seen.add(path);rows.push({path,oldBlob:m[1],newBlob:m[2]});
    }
    return rows;
  }
  const dir=mkdtempSync(join(tmpdir(),'c34-raw-'));
  const env={PATH:process.env.PATH,HOME:dir,GIT_CONFIG_NOSYSTEM:'1',
    GIT_CONFIG_GLOBAL:join(dir,'empty-config'),GIT_NO_REPLACE_OBJECTS:'1',
    GIT_AUTHOR_NAME:'Synthetic',GIT_AUTHOR_EMAIL:'synthetic@example.invalid',
    GIT_COMMITTER_NAME:'Synthetic',GIT_COMMITTER_EMAIL:'synthetic@example.invalid'};
  const git=(args,input)=>execFileSync('git',args,{cwd:dir,env,input,timeout:10000,maxBuffer:65536,stdio:['pipe','pipe','pipe']});
  const str=(args,input)=>git(args,input).toString().trim();
  try{
    git(['init','--quiet','--object-format=sha1']);
    const a=str(['hash-object','-w','--stdin'],'before'),b=str(['hash-object','-w','--stdin'],'after');
    const tree=(mode,type,id)=>str(['mktree'],mode+' '+type+' '+id+'\tcandidate.md\n');
    const commit=t=>str(['commit-tree',t,'-m','synthetic']);
    const base=commit(tree('100644','blob',a));
    const diff=(x,y)=>git(['diff','--raw','-z','--no-abbrev','--no-renames','--no-ext-diff','--no-textconv','--ignore-submodules=none',x,y,'--']);
    assert.deepEqual(parseRawBlobChanges(diff(base,commit(tree('100644','blob',b)))),[{path:'candidate.md',oldBlob:a,newBlob:b}]);
    assert.equal(parseRawBlobChanges(diff(base,commit(tree('100755','blob',a)))),null);
    assert.equal(parseRawBlobChanges(diff(base,commit(tree('120000','blob',b)))),null);
    assert.equal(parseRawBlobChanges(diff(base,commit(tree('160000','commit',base)))),null);
    const newTarget = commit(tree('100644', 'blob', b));
    const oldGitlink = commit(tree('160000', 'commit', base));
    const newGitlink = commit(tree('160000', 'commit', newTarget));
    const gitlinkUpdate = diff(oldGitlink, newGitlink);
    assert.deepEqual(gitlinkUpdate, Buffer.from(
      ':160000 160000 ' + base + ' ' + newTarget + ' M\0candidate.md\0',
    ));
    assert.equal(parseRawBlobChanges(gitlinkUpdate), null);
    const mixedTree = (blob, target) => str(['mktree'],
      '100644 blob ' + blob + '\tcandidate.md\n' +
      '160000 commit ' + target + '\tfixture-submodule\n');
    const mixedUpdate = diff(commit(mixedTree(a, base)), commit(mixedTree(b, newTarget)));
    assert.deepEqual(mixedUpdate, Buffer.from(
      ':100644 100644 ' + a + ' ' + b + ' M\0candidate.md\0' +
      ':160000 160000 ' + base + ' ' + newTarget + ' M\0fixture-submodule\0',
    ));
    assert.equal(parseRawBlobChanges(mixedUpdate), null);
    const regularTree = (candidate, second) => str(['mktree'],
      '100644 blob ' + candidate + '\tcandidate.md\n' +
      '100644 blob ' + second + '\tsecond.md\n');
    const regularUpdate = diff(commit(regularTree(a, b)), commit(regularTree(b, a)));
    assert.deepEqual(parseRawBlobChanges(regularUpdate), [
      { path: 'candidate.md', oldBlob: a, newBlob: b },
      { path: 'second.md', oldBlob: b, newBlob: a },
    ]);
    const secondPathStart = regularUpdate.lastIndexOf(0, regularUpdate.length - 2) + 1;
    assert.equal(regularUpdate.subarray(secondPathStart).toString(), 'second.md\0');
    assert.equal(parseRawBlobChanges(regularUpdate.subarray(0, secondPathStart + 3)), null);
    assert.equal(parseRawBlobChanges(regularUpdate.subarray(0, secondPathStart)), null);
    assert.equal(parseRawBlobChanges(diff(commit(tree('100755','blob',a)),commit(tree('100755','blob',b)))),null);
    const row=':100644 100644 '+a+' '+b+' M\0candidate.md\0';
    assert.equal(parseRawBlobChanges(Buffer.from(row.slice(0,-1))),null);
    assert.equal(parseRawBlobChanges(Buffer.from(row+row)),null);
    assert.equal(parseRawBlobChanges(Buffer.from(row.replace(a,'0'.repeat(40)))),null);
    assert.equal(parseRawBlobChanges(Buffer.from(row.replace(b,a))),null);
    console.log('Native raw Git evidence: 17 assertions; regular blob identity only, closure unresolved');
  }finally{rmSync(dir,{recursive:true,force:true});}
}


// Consolidated synthetic receipt agreement. Not an event authentication or release gate.
{
  function agree(expected, ancestry, names, raw, treePins) {
    const sha=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x)&&!/^0+$/.test(x);
    if (!expected || !ancestry || !names || !raw || !treePins ||
        ![expected.base,expected.head,ancestry.mergeBase].every(sha) ||
        expected.base===expected.head || ancestry.base!==expected.base ||
        ancestry.head!==expected.head || ancestry.unique!==true) return false;
    for(const receipt of [names,raw,treePins])
      if(receipt.from!==ancestry.mergeBase || receipt.to!==expected.head ||
         receipt.complete!==true || !Array.isArray(receipt.rows) ||
         !receipt.rows.length || receipt.rows.length>=300) return false;
    const paths=new Set(names.rows);
    if(paths.size!==names.rows.length || raw.rows.length!==paths.size ||
       treePins.rows.length!==paths.size) return false;
    const pins=new Map();
    for(const row of treePins.rows){
      if(!row || pins.has(row.path) || !paths.has(row.path)) return false;
      pins.set(row.path,row);
    }
    for(const row of raw.rows){
      if(!row || !paths.delete(row.path) || typeof row.path!=='string' ||
         /[\x00-\x1f\x7f\\]/.test(row.path) ||
         row.path.split('/').some(p=>!p||p==='.'||p==='..') ||
         !sha(row.oldBlob)||!sha(row.newBlob)||row.oldBlob===row.newBlob) return false;
      const pin=pins.get(row.path);
      if(!pin || pin.oldMode!=='100644'||pin.newMode!=='100644'||
         pin.oldBlob!==row.oldBlob||pin.newBlob!==row.newBlob) return false;
    }
    return paths.size===0;
  }
  const id=n=>String(n).repeat(40);
  const expected={base:id(1),head:id(2)};
  const ancestry={...expected,mergeBase:id(3),unique:true};
  const envelope={from:id(3),to:id(2),complete:true};
  const row={path:'docs/synthetic.md',oldBlob:id(4),newBlob:id(5)};
  const names={...envelope,rows:[row.path]};
  const raw={...envelope,rows:[row]};
  const treePins={...envelope,rows:[{...row,oldMode:'100644',newMode:'100644'}]};
  assert.equal(agree(expected,ancestry,names,raw,treePins),true);
  assert.equal(agree(expected,{...ancestry,unique:false},names,raw,treePins),false);
  assert.equal(agree(expected,{...ancestry,head:id(6)},names,raw,treePins),false);
  assert.equal(agree(expected,ancestry,{...names,from:id(1)},raw,treePins),false);
  assert.equal(agree(expected,ancestry,names,{...raw,to:id(6)},treePins),false);
  assert.equal(agree(expected,ancestry,names,{...raw,complete:false},treePins),false);
  assert.equal(agree(expected,ancestry,{...names,rows:['docs/other.md']},raw,treePins),false);
  assert.equal(agree(expected,ancestry,names,{...raw,rows:[{...row,newBlob:id(6)}]},treePins),false);
  assert.equal(agree(expected,ancestry,names,raw,{...treePins,rows:[{...treePins.rows[0],newMode:'100755'}]}),false);
  assert.equal(agree(expected,ancestry,{...names,rows:[row.path,row.path]},raw,treePins),false);

  // Native consolidated receipt fixture: independent tree lookups, not copied raw pins.
  {
    const {execFileSync}=await import('node:child_process');
    const {mkdtempSync,rmSync}=await import('node:fs');
    const {tmpdir}=await import('node:os');
    const {join}=await import('node:path');
    const dir=mkdtempSync(join(tmpdir(),'c34-agreement-'));
    const env={PATH:process.env.PATH,HOME:dir,GIT_CONFIG_NOSYSTEM:'1',
      GIT_CONFIG_GLOBAL:join(dir,'empty-config'),GIT_NO_REPLACE_OBJECTS:'1',
      GIT_AUTHOR_NAME:'Synthetic',GIT_AUTHOR_EMAIL:'synthetic@example.invalid',
      GIT_COMMITTER_NAME:'Synthetic',GIT_COMMITTER_EMAIL:'synthetic@example.invalid'};
    const git=(args,input)=>execFileSync('git',args,{cwd:dir,env,input,timeout:10000,maxBuffer:65536,stdio:['pipe','pipe','pipe']});
    const str=(args,input)=>git(args,input).toString().trim();
    const fields=bytes=>{
      assert.ok(bytes.length && bytes.at(-1)===0);
      return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes).slice(0,-1).split('\0');
    };
    try {
      git(['init','--quiet','--object-format=sha1']);
      const file='candidate space.md';
      const blob=s=>str(['hash-object','-w','--stdin'],s);
      const tree=(id,mode='100644')=>str(['mktree'],mode+' blob '+id+'\t'+file+'\n');
      const commit=(t,parent,msg)=>str(['commit-tree',t,...(parent?['-p',parent]:[]),'-m',msg]);
      const original=tree(blob('before')), modified=tree(blob('after'));
      const root=commit(original,null,'root');
      const base=commit(original,root,'base');
      const head=commit(modified,root,'head');
      function collect(base,head,readRaw = bytes => bytes){
        const bases=str(['merge-base','--all',base,head]).split('\n');
        assert.equal(bases.length,1);
        const from=bases[0],to=head;
        const args=['-z','--no-renames','--no-ext-diff','--no-textconv','--ignore-submodules=none',from,to,'--'];
        const names=fields(git(['diff','--name-status',...args]));
        const raw=fields(readRaw(git(['diff','--raw','--no-abbrev',...args])));
        assert.equal(names.length%2,0);assert.equal(raw.length%2,0);
        const nameRows=[],rawRows=[],pins=[];
        for(let i=0;i<names.length;i+=2){
          assert.equal(names[i],'M');nameRows.push(names[i+1]);
        }
        for(let i=0;i<raw.length;i+=2){
          const m=/^:100644 100644 ([0-9a-f]{40}) ([0-9a-f]{40}) M$/.exec(raw[i]);
          assert.ok(m);rawRows.push({path:raw[i+1],oldBlob:m[1],newBlob:m[2]});
        }
        const entry=(commit,path)=>{
          const rows=fields(git(['--literal-pathspecs','ls-tree','-z',commit,'--',path]));
          assert.equal(rows.length,1);
          const m=/^([0-7]{6}) blob ([0-9a-f]{40})\t(.*)$/.exec(rows[0]);
          assert.ok(m);assert.equal(m[3],path);
          assert.equal(str(['cat-file','-t',m[2]]),'blob');
          return {mode:m[1],blob:m[2]};
        };
        for(const path of nameRows){
          const a=entry(from,path),b=entry(to,path);
          pins.push({path,oldMode:a.mode,newMode:b.mode,oldBlob:a.blob,newBlob:b.blob});
        }
        const receipt=rows=>({from,to,complete:true,rows});
        return [{base,head},{base,head,mergeBase:from,unique:true},receipt(nameRows),receipt(rawRows),receipt(pins)];
      }
      const receipts=collect(base,head);
      assert.equal(receipts[1].mergeBase,root);
      assert.equal(agree(...receipts),true);
      const wrong=structuredClone(receipts);
      wrong[4].rows[0].newBlob=wrong[4].rows[0].oldBlob;
      assert.equal(agree(...wrong),false);
      const wrongBase=structuredClone(receipts);wrongBase[2].from=base;
      assert.equal(agree(...wrongBase),false);
      const second='candidate [2].md';
      const multiTree=(a,b)=>str(['mktree'],
        '100644 blob '+a+'\t'+file+'\n100644 blob '+b+'\t'+second+'\n');
      const multiRoot=commit(multiTree(blob('one'),blob('two')),null,'multi root');
      const multiBase=commit(multiTree(blob('one'),blob('two')),multiRoot,'multi base');
      const multiHead=commit(multiTree(blob('three'),blob('four')),multiRoot,'multi head');
      const multi=collect(multiBase,multiHead);
      assert.equal(multi[1].mergeBase,multiRoot);
      assert.deepEqual(new Set(multi[2].rows),new Set([file,second]));
      assert.equal(agree(...multi),true);
      const omittedRawRecord = collect(multiBase, multiHead, bytes => {
        const firstHeaderEnd = bytes.indexOf(0);
        const firstPathEnd = bytes.indexOf(0, firstHeaderEnd + 1);
        return bytes.subarray(0, firstPathEnd + 1);
      });
      assert.deepEqual(omittedRawRecord[3].rows, multi[3].rows.slice(0, 1));
      assert.deepEqual(omittedRawRecord[2], multi[2]);
      assert.equal(agree(...omittedRawRecord), false);
      console.log('Native receipt agreement rejected omission at a complete raw record boundary');
      const extraRow = { ...multi[3].rows[0], path: 'unexpected.md' };
      const extraRawRecord = collect(multiBase, multiHead, bytes => Buffer.concat([
        bytes,
        Buffer.from(':100644 100644 ' + extraRow.oldBlob + ' ' + extraRow.newBlob +
          ' M\0' + extraRow.path + '\0'),
      ]));
      assert.deepEqual(extraRawRecord[3].rows, [...multi[3].rows, extraRow]);
      assert.deepEqual(extraRawRecord[2], multi[2]);
      assert.equal(agree(...extraRawRecord), false);
      console.log('Native receipt agreement rejected an extra well-formed raw record');
      const substitutedRawRecord = collect(multiBase, multiHead, bytes => {
        const records = fields(bytes);
        records[1] = extraRow.path;
        return Buffer.from(records.join('\0') + '\0');
      });
      assert.deepEqual(substitutedRawRecord[3].rows, [extraRow, ...multi[3].rows.slice(1)]);
      assert.deepEqual(substitutedRawRecord[2], multi[2]);
      assert.equal(agree(...substitutedRawRecord), false);
      console.log('Native receipt agreement rejected a substituted path with unchanged record count');
      const swappedBlobPairs = collect(multiBase, multiHead, bytes => {
        const [firstHeader, firstPath, secondHeader, secondPath] = fields(bytes);
        return Buffer.from([secondHeader, firstPath, firstHeader, secondPath, ''].join('\0'));
      });
      const [firstRow, secondRow] = multi[3].rows;
      assert.deepEqual(swappedBlobPairs[3].rows, [
        { ...secondRow, path: firstRow.path },
        { ...firstRow, path: secondRow.path },
      ]);
      assert.deepEqual(swappedBlobPairs[2], multi[2]);
      assert.deepEqual(swappedBlobPairs[4], multi[4]);
      assert.equal(agree(...swappedBlobPairs), false);
      console.log('Native receipt agreement rejected blob pairs swapped between valid paths');
      for(const index of [2,3,4]){
        const partial=structuredClone(multi);
        partial[index].rows.pop();
        assert.equal(agree(...partial),false);
        const incomplete=structuredClone(multi);
        incomplete[index].complete=false;
        assert.equal(agree(...incomplete),false);
      }
      const reordered=structuredClone(multi);
      reordered[3].rows.reverse();reordered[4].rows.reverse();
      assert.equal(agree(...reordered),true);
      // Independent full recursive tree enumeration detects correlated omissions.
      function completeTree(commitId) {
        const bytes=git(['ls-tree','-r','-z','--full-tree',commitId]);
        const rows=new Map();
        for(const field of bytes.length?fields(bytes):[]){
          const m=/^([0-7]{6}) (blob|commit) ([0-9a-f]{40})\t(.+)$/.exec(field);
          assert.ok(m);
          assert.ok(!rows.has(m[4]));
          rows.set(m[4],{mode:m[1],type:m[2],blob:m[3]});
        }
        return rows;
      }
      function completeAgreement(receipts) {
        try {
          if(!agree(...receipts)) return false;
          const {mergeBase}=receipts[1],{head}=receipts[0];
          const actualBases=str(['merge-base','--all',receipts[0].base,head]).trim().split(/\s+/);
          if(actualBases.length!==1||actualBases[0]!==mergeBase) return false;
          const before=completeTree(mergeBase),after=completeTree(head);
          const changed=new Map();
          for(const path of new Set([...before.keys(),...after.keys()])){
            const a=before.get(path),b=after.get(path);
            if(!a||!b) return false;
            if(a.mode===b.mode&&a.type===b.type&&a.blob===b.blob) continue;
            if(a.mode!=='100644'||b.mode!=='100644'||a.type!=='blob'||b.type!=='blob') return false;
            changed.set(path,{oldBlob:a.blob,newBlob:b.blob});
          }
          return changed.size===receipts[3].rows.length &&
            receipts[3].rows.every(row=>{
              const pin=changed.get(row.path);
              return pin && pin.oldBlob===row.oldBlob && pin.newBlob===row.newBlob;
            });
        } catch {return false;}
      }
      assert.equal(completeAgreement(multi),true);
      assert.equal(completeAgreement(reordered),true);
      const correlated=structuredClone(multi);
      for(const i of [2,3,4]) correlated[i].rows=correlated[i].rows.filter(row=>(typeof row==='string'?row:row.path)!==second);
      assert.equal(agree(...correlated),true);
      assert.equal(completeAgreement(correlated),false);
      console.log('Recursive tree enumeration detects correlated omission; synthetic evidence only');
      // Nested tree and bounded-output regressions (synthetic Git objects only).
      const nestedTree=(value, extra=false)=> {
        const child=str(['mktree'],'100644 blob '+blob(value)+'\tleaf.md\n');
        return str(['mktree'],'040000 tree '+child+'\tdocs\n'+
          '100644 blob '+blob(value)+'\t'+file+'\n'+
          (extra?'100644 blob '+blob('extra')+'\textra.md\n':''));
      };
      const nestedRoot=commit(nestedTree('old'),null,'nested root');
      const nestedHead=commit(nestedTree('new'),nestedRoot,'nested head');
      const nested=collect(nestedRoot,nestedHead);
      assert.deepEqual(new Set(nested[2].rows),new Set([file,'docs/leaf.md']));
      assert.equal(completeAgreement(nested),true);
      for(const extra of [true,false]){
        const from=extra?nestedRoot:commit(nestedTree('old',true),null,'extra root');
        const to=commit(nestedTree('new',extra),from,'changed membership');
        const subset=structuredClone(nested);
        subset[0]={base:from,head:to};
        subset[1]={base:from,head:to,mergeBase:from,unique:true};
        for(const i of [2,3,4]) Object.assign(subset[i],{from,to});
        assert.equal(agree(...subset),true);
        assert.equal(completeAgreement(subset),false);
      }
      const unchangedBlob=blob('unchanged');
      const hugeEntries=Array.from({length:1100},(_,i)=>
        '100644 blob '+unchangedBlob+'\tlong-file-'+String(i).padStart(5,'0')+'.md\n').join('');
      const hugeTree=value=>str(['mktree'],hugeEntries+'100644 blob '+blob(value)+'\t'+file+'\n');
      const hugeBase=commit(hugeTree('old'),null,'large root');
      const hugeHead=commit(hugeTree('new'),hugeBase,'large head');
      const huge=collect(hugeBase,hugeHead);
      assert.equal(agree(...huge),true);
      assert.equal(completeAgreement(huge),false);
      console.log('Recursive tree regression: nested paths, membership changes and bounded output');

      // Native receipt to manifest binding: derive candidate inputs from the same
      // synthetic Git objects, not independently asserted diff or inventory flags.
      const graphDir=entries=>{
        const groups=new Map(), rows=[];
        for(const [path,id] of entries){
          const slash=path.indexOf('/');
          if(slash<0) rows.push('100644 blob '+id+'\t'+path+'\n');
          else {
            const name=path.slice(0,slash);
            if(!groups.has(name)) groups.set(name,[]);
            groups.get(name).push([path.slice(slash+1),id]);
          }
        }
        for(const [name,children] of groups)
          rows.push('040000 tree '+graphDir(children)+'\t'+name+'\n');
        return str(['mktree'],rows.join(''));
      };
      const graphEntries=value=>[['scripts/signed.mjs',blob('signed source')],[dep,blob('generated input')],[census,blob(value)]];
      const graphBase=commit(graphDir(graphEntries('old')),null,'graph base');
      const graphHead=commit(graphDir(graphEntries('new')),graphBase,'graph head');
      const graphReceipts=collect(graphBase,graphHead);
      const graphManifest={...structuredClone(fixture),checkout:graphHead,diffCheckout:graphHead,
        tree:[...completeTree(graphHead)].map(([path,e])=>({path,mode:e.mode,blob:e.blob}))};
      for(const n of graphManifest.nodes) n.blob=graphManifest.tree.find(t=>t.path===n.path).blob;
      function classifyNative(receipts,m){
        const fail={candidate:false,closureProven:false,bypassAuthorized:false,recommendation:'full'};
        try {
          if(!m || !completeAgreement(receipts)||m.checkout!==receipts[0].head) return fail;
          // Validate supplied rows before digesting or replacing them with native evidence.
          if(!verifyManifest(m).candidate) return fail;
          const tree=[...completeTree(receipts[0].head)].map(([path,e])=>({path,mode:e.mode,blob:e.blob}));
          const diff=receipts[3].rows.map(r=>({path:r.path,status:'modified'}));
          const canonical=rows=>JSON.stringify(rows.map(r=>[r.path,r.status]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0));
          if(inventoryDigest(tree)!==inventoryDigest(m.tree)||
            canonical(diff)!==canonical(m.diff)) return fail;
          return verifyManifest({...m,tree,diff});
        } catch {return fail;}
      }
      assert.equal(classifyNative(graphReceipts,graphManifest).candidate,true);
      const unresolved=structuredClone(graphManifest);
      unresolved.nodes[0].unresolved.push('runtime input');
      assert.equal(classifyNative(graphReceipts,unresolved).candidate,false);
      const stale=structuredClone(graphManifest);stale.checkout=graphBase;
      assert.equal(classifyNative(graphReceipts,stale).candidate,false);
      const wrongInventory=structuredClone(graphManifest);wrongInventory.tree[0].blob=sha('wrong');
      assert.equal(classifyNative(graphReceipts,wrongInventory).candidate,false);
      for(const m of [graphManifest,unresolved,stale,wrongInventory]){
        const result=classifyNative(graphReceipts,m);
        assert.equal(result.bypassAuthorized,false);
        assert.equal(result.closureProven,false);
        assert.equal(result.recommendation,'full');
      }
      console.log('Native receipt to manifest binding: synthetic candidate and unresolved dependency rejection');

      // Malformed manifest inputs must return conservative results, never throw.
      const malformed=[null,{},...[
        m=>m.tree=null,m=>m.tree[0]=null,m=>m.diff=null,
        m=>m.diff.push(m.diff[0]),m=>m.nodes=null,m=>m.roots=null
      ].map(mutate=>{const m=structuredClone(graphManifest);mutate(m);return m;})];
      for(const m of malformed){
        const result=classifyNative(graphReceipts,m);
        assert.equal(result.candidate,false);
        assert.equal(result.bypassAuthorized,false);
        assert.equal(result.closureProven,false);
        assert.equal(result.recommendation,'full');
      }
      const reorderedManifest=structuredClone(graphManifest);
      reorderedManifest.tree.reverse();
      reorderedManifest.nodes.reverse();
      assert.equal(classifyNative(graphReceipts,reorderedManifest).candidate,true);
      console.log('Native manifest binding: malformed inputs fail closed; inventory ordering immaterial');

      // A correlated forged merge-base receipt must not establish native closure.
      const forgedBase=structuredClone(graphReceipts);
      // Distinct endpoints are required by the receipt agreement model.
      const descendant=commit(graphDir(graphEntries('new')),graphHead,'descendant');
      forgedBase[0].base=descendant;
      forgedBase[1].base=descendant;
      assert.equal(str(['merge-base','--all',descendant,graphHead]),graphHead);
      assert.equal(agree(...forgedBase),true);
      assert.equal(completeAgreement(forgedBase),false);
      assert.equal(classifyNative(forgedBase,graphManifest).candidate,false);
      console.log('Native receipt ancestry: correlated false merge base rejected');

      // Criss-cross history has two equally valid merge bases. A receipt
      // selecting just one must not be treated as a unique ancestry proof.
      const left=commit(graphDir(graphEntries('old')),graphBase,'left');
      const right=commit(graphDir(graphEntries('old')),graphBase,'right');
      const merge=(parents,value,msg)=>str(['commit-tree',graphDir(graphEntries(value)),...parents.flatMap(p=>['-p',p]),'-m',msg]);
      const crossBase=merge([left,right],'old','cross base');
      const crossHead=merge([right,left],'new','cross head');
      assert.deepEqual(new Set(str(['merge-base','--all',crossBase,crossHead]).split('\n')),new Set([left,right]));
      const ambiguous=collect(left,crossHead);
      ambiguous[0].base=crossBase;
      ambiguous[1].base=crossBase;
      const crossManifest={...structuredClone(graphManifest),checkout:crossHead,diffCheckout:crossHead};
      assert.equal(agree(...ambiguous),true);
      assert.equal(completeAgreement(ambiguous),false);
      assert.equal(classifyNative(ambiguous,crossManifest).candidate,false);
      console.log('Native receipt ancestry: ambiguous merge bases rejected');



      // A valid receipt for another commit with identical tree bytes is not
      // interchangeable with the manifest's pinned checkout.
      const twinHead=commit(graphDir(graphEntries('new')),graphBase,'distinct identical tree head');
      assert.notEqual(twinHead,graphHead);
      assert.equal(str(['rev-parse',twinHead+'^{tree}']),str(['rev-parse',graphHead+'^{tree}']));
      const twinReceipts=collect(graphBase,twinHead);
      assert.equal(completeAgreement(twinReceipts),true);
      assert.equal(classifyNative(twinReceipts,graphManifest).candidate,false);
      const rebound={...structuredClone(graphManifest),checkout:twinHead,diffCheckout:twinHead};
      assert.equal(classifyNative(twinReceipts,rebound).candidate,true);
      assert.equal(classifyNative(twinReceipts,rebound).bypassAuthorized,false);
      console.log('Native receipt identity: identical tree at distinct commit requires explicit checkout binding');

      // Independently supplied synthetic event endpoints must bind the receipt.
      // This is not authentication of a real GitHub event.
      function classifyForEvent(expected, receipts, manifest) {
        const fail={candidate:false,closureProven:false,bypassAuthorized:false,recommendation:'full'};
        const valid=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x)&&!/^0+$/.test(x);
        if(!expected || !valid(expected.base) || !valid(expected.head) ||
           expected.base===expected.head || !Array.isArray(receipts) ||
           receipts[0]?.base!==expected.base || receipts[0]?.head!==expected.head) return fail;
        return classifyNative(receipts,manifest);
      }
      const event={base:graphBase,head:graphHead};
      assert.equal(classifyForEvent(event,graphReceipts,graphManifest).candidate,true);
      for(const [expected,receipts,manifest] of [
        [null,graphReceipts,graphManifest],
        [{head:graphHead},graphReceipts,graphManifest],
        [{...event,base:graphHead},graphReceipts,graphManifest],
        [{...event,base:'0'.repeat(40)},graphReceipts,graphManifest],
        [event,twinReceipts,rebound],
        [event,null,graphManifest],
        [{...event,base:root},graphReceipts,graphManifest]
      ]){
        assert.deepEqual(classifyForEvent(expected,receipts,manifest),
          {candidate:false,closureProven:false,bypassAuthorized:false,recommendation:'full'});
      }
      assert.equal(classifyForEvent(event,graphReceipts,graphManifest).bypassAuthorized,false);
      console.log('Synthetic event endpoint binding: independent expected identities required; no event authentication');

      // Push comparisons use the before commit; PR comparisons use a unique
      // merge base. This synthetic adapter does not authenticate event payloads.
      function classifyComparison(expected, receipts, manifest) {
        const fail={candidate:false,closureProven:false,bypassAuthorized:false,recommendation:'full'};
        if (!expected || !['push','pull_request'].includes(expected.kind)) return fail;
        if (expected.kind==='push' &&
            (expected.forced!==false || receipts?.[1]?.mergeBase!==expected.base)) return fail;
        return classifyForEvent(expected,receipts,manifest);
      }
      const pushEvent={...event,kind:'push',forced:false};
      assert.equal(classifyComparison(pushEvent,graphReceipts,graphManifest).candidate,true);
      assert.equal(classifyComparison({...pushEvent,forced:true},graphReceipts,graphManifest).candidate,false);
      assert.equal(classifyComparison({...pushEvent,forced:undefined},graphReceipts,graphManifest).candidate,false);
      assert.equal(classifyComparison({...pushEvent,kind:'workflow_dispatch'},graphReceipts,graphManifest).candidate,false);
      const divergentBase=commit(graphDir(graphEntries('old')),graphBase,'divergent event base');
      const divergentReceipts=collect(divergentBase,graphHead);
      const prEvent={base:divergentBase,head:graphHead,kind:'pull_request'};
      assert.equal(classifyComparison(prEvent,divergentReceipts,graphManifest).candidate,true);
      assert.equal(classifyComparison({...prEvent,kind:'push',forced:false},divergentReceipts,graphManifest).candidate,false);
      assert.equal(classifyComparison({...prEvent,base:graphBase},divergentReceipts,graphManifest).candidate,false);
      assert.equal(classifyComparison(prEvent,divergentReceipts,graphManifest).bypassAuthorized,false);
      console.log('Synthetic comparison semantics: push before versus PR merge base; no release authority');

      // Synthetic event eligibility is separate from comparison correctness.
      function classifyEligibleComparison(expected, receipts, manifest) {
        const fail={candidate:false,closureProven:false,bypassAuthorized:false,recommendation:'full'};
        if (!expected || expected.repository !== 'bob8675309/DNDNEXT' ||
            expected.attempt !== 1 || expected.cancelled !== false) return fail;
        if (expected.kind === 'pull_request' &&
            (expected.headRepository !== expected.repository ||
             expected.baseRepository !== expected.repository)) return fail;
        return classifyComparison(expected,receipts,manifest);
      }
      const eligible={...prEvent,repository:'bob8675309/DNDNEXT',
        headRepository:'bob8675309/DNDNEXT',baseRepository:'bob8675309/DNDNEXT',
        attempt:1,cancelled:false};
      const eligiblePush={...pushEvent,repository:eligible.repository,attempt:1,cancelled:false};
      assert.equal(classifyEligibleComparison(eligible,divergentReceipts,graphManifest).candidate,true);
      assert.equal(classifyEligibleComparison(eligiblePush,graphReceipts,graphManifest).candidate,true);
      for (const patch of [
        {headRepository:'fork/DNDNEXT'}, {headRepository:undefined},
        {baseRepository:undefined}, {repository:undefined},
        {attempt:2}, {attempt:undefined}, {attempt:'1'},
        {cancelled:true}, {cancelled:undefined}
      ]) {
        assert.deepEqual(classifyEligibleComparison({...eligible,...patch},divergentReceipts,graphManifest),
          {candidate:false,closureProven:false,bypassAuthorized:false,recommendation:'full'});
      }
      assert.equal(classifyEligibleComparison(eligible,divergentReceipts,graphManifest).bypassAuthorized,false);
      console.log('Synthetic event eligibility: fork, rerun and cancellation rejected; no authenticated event proof');

      // Bind synthetic PR checkout identity to the actual merge parents.
      // A PR merge checkout is not interchangeable with the source head.
      function classifyMergeCheckout(expected, receipts, manifest, checkout) {
        const fail={candidate:false,closureProven:false,bypassAuthorized:false,recommendation:'full'};
        try {
          if (!expected || expected.kind!=='pull_request' ||
              typeof checkout!=='string' || !/^[0-9a-f]{40}$/.test(checkout)) return fail;
          const parents=str(['show','-s','--format=%P',checkout]).split(' ');
          if (parents.length!==2 || parents[0]!==expected.base ||
              parents[1]!==expected.head) return fail;
          // A merge tree different from the reviewed source tree introduces
          // additional inputs that this source-only manifest does not cover.
          if (str(['rev-parse',checkout+'^{tree}'])!==
              str(['rev-parse',expected.head+'^{tree}'])) return fail;
          return classifyEligibleComparison(expected,receipts,manifest);
        } catch {return fail;}
      }
      const syntheticMerge=merge([divergentBase,graphHead],'new','synthetic PR checkout');
      assert.equal(classifyMergeCheckout(eligible,divergentReceipts,graphManifest,syntheticMerge).candidate,true);
      for(const checkout of [
        graphHead, null, '0'.repeat(40),
        merge([graphHead,divergentBase],'new','reversed parents'),
        merge([graphBase,graphHead],'new','stale base'),
        merge([divergentBase,graphHead],'different','different merge tree')
      ]) {
        assert.deepEqual(classifyMergeCheckout(eligible,divergentReceipts,graphManifest,checkout),
          {candidate:false,closureProven:false,bypassAuthorized:false,recommendation:'full'});
      }
      assert.equal(classifyMergeCheckout(eligible,divergentReceipts,graphManifest,syntheticMerge).bypassAuthorized,false);
      console.log('Synthetic PR checkout: ordered merge parents and tree identity required; no authenticated event proof');

      // Push checkout must match the event head, not merely its tree.
      function classifyPushCheckout(expected, receipts, manifest, checkout) {
        const fail={candidate:false,closureProven:false,bypassAuthorized:false,recommendation:'full'};
        try {
          if (!expected || expected.kind!=='push' ||
              typeof checkout!=='string' || !/^[0-9a-f]{40}$/.test(checkout) ||
              checkout!==expected.head || str(['cat-file','-t',checkout])!=='commit') return fail;
          return classifyEligibleComparison(expected,receipts,manifest);
        } catch {return fail;}
      }
      const pushResult=classifyPushCheckout(eligiblePush,graphReceipts,graphManifest,graphHead);
      assert.equal(pushResult.candidate,true);
      assert.equal(pushResult.bypassAuthorized,false);
      assert.equal(pushResult.closureProven,false);
      assert.equal(pushResult.recommendation,'full');
      for(const checkout of [twinHead,graphBase,null,undefined,'0'.repeat(40),
        str(['rev-parse',graphHead+'^{tree}'])]) {
        assert.deepEqual(classifyPushCheckout(eligiblePush,graphReceipts,graphManifest,checkout),
          {candidate:false,closureProven:false,bypassAuthorized:false,recommendation:'full'});
      }
      assert.equal(classifyPushCheckout({...eligiblePush,forced:true},graphReceipts,graphManifest,graphHead).candidate,false);
      assert.equal(classifyPushCheckout(eligiblePush,twinReceipts,rebound,twinHead).candidate,false);
      console.log('Synthetic push checkout: exact commit required even for identical trees; no release authority');

      // Synthetic required-check receipt consistency, not branch protection
      // discovery or authentication. A matching receipt never grants bypass.
      function classifyCheckReceipt(expected, receipt) {
        const validId=x=>Number.isSafeInteger(x)&&x>0;
        const matches=Boolean(expected && receipt &&
          typeof expected.head==='string' && /^[0-9a-f]{40}$/.test(expected.head) &&
          !/^0+$/.test(expected.head) &&
          validId(expected.appId) && validId(expected.runId) &&
          validId(expected.attempt) && validId(expected.workflowId) &&
          typeof expected.name==='string' && expected.name.length>0 &&
          receipt.head===expected.head && receipt.appId===expected.appId &&
          receipt.runId===expected.runId && receipt.attempt===expected.attempt &&
          receipt.workflowId===expected.workflowId && receipt.name===expected.name &&
          receipt.status==='completed' && receipt.conclusion==='success');
        return {receiptMatches:matches,signedAccepted:false,bypassAuthorized:false,
          recommendation:'full'};
      }
      const checkExpected={head:graphHead,appId:101,runId:202,attempt:2,
        workflowId:303,name:'synthetic signed check'};
      const checkReceipt={...checkExpected,status:'completed',conclusion:'success'};
      assert.deepEqual(classifyCheckReceipt(checkExpected,checkReceipt),
        {receiptMatches:true,signedAccepted:false,bypassAuthorized:false,recommendation:'full'});
      for(const patch of [
        {head:twinHead},{appId:102},{runId:201},{attempt:1},{workflowId:304},
        {name:'other check'},{status:'in_progress'},{conclusion:'skipped'},
        {conclusion:'neutral'},{conclusion:'cancelled'},{conclusion:'failure'},
        {appId:undefined},{attempt:'2'}
      ]) {
        assert.deepEqual(classifyCheckReceipt(checkExpected,{...checkReceipt,...patch}),
          {receiptMatches:false,signedAccepted:false,bypassAuthorized:false,recommendation:'full'});
      }
      assert.equal(classifyCheckReceipt(null,checkReceipt).receiptMatches,false);
      assert.equal(classifyCheckReceipt(checkExpected,null).receiptMatches,false);
      console.log('Synthetic check receipts: exact producer, workflow, run, attempt and head required; no signed acceptance');

      // Synthetic collection completeness: never select a convenient success
      // from duplicate, conflicting or partially retrieved check records.
      function classifyCheckCollection(expected, collection) {
        const fail={receiptMatches:false,signedAccepted:false,bypassAuthorized:false,recommendation:'full'};
        if (!collection || collection.complete!==true ||
            !Array.isArray(collection.records) ||
            !Number.isSafeInteger(collection.total) ||
            collection.total!==collection.records.length ||
            collection.records.length!==1) return fail;
        return classifyCheckReceipt(expected,collection.records[0]);
      }
      const completeChecks={complete:true,total:1,records:[checkReceipt]};
      assert.equal(classifyCheckCollection(checkExpected,completeChecks).receiptMatches,true);
      for(const collection of [
        null, {...completeChecks,complete:false}, {...completeChecks,complete:undefined},
        {...completeChecks,total:2}, {...completeChecks,total:'1'},
        {complete:true,total:0,records:[]},
        {complete:true,total:2,records:[checkReceipt,checkReceipt]},
        {complete:true,total:2,records:[checkReceipt,{...checkReceipt,conclusion:'failure'}]},
        {complete:true,total:2,records:[{...checkReceipt,attempt:1},checkReceipt]},
        {...completeChecks,records:[null]}
      ]) {
        assert.deepEqual(classifyCheckCollection(checkExpected,collection),
          {receiptMatches:false,signedAccepted:false,bypassAuthorized:false,recommendation:'full'});
      }
      assert.equal(classifyCheckCollection(checkExpected,completeChecks).signedAccepted,false);
      console.log('Synthetic check collection: incomplete and ambiguous receipts rejected; no authenticated pagination proof');

      // Synthetic pagination envelope for the single required-check collection.
      // Contiguous pages and totals are consistency checks, not API authentication.
      function classifyCheckPages(expected, envelope) {
        const fail={receiptMatches:false,signedAccepted:false,bypassAuthorized:false,recommendation:'full'};
        if (!envelope || !Number.isSafeInteger(envelope.total) || envelope.total<1 ||
            !Number.isSafeInteger(envelope.pageSize) || envelope.pageSize<1 ||
            envelope.pageSize>100 || !Array.isArray(envelope.pages)) return fail;
        const count=Math.ceil(envelope.total/envelope.pageSize);
        if(count>100 || envelope.pages.length!==count) return fail;
        const records=[];
        for(let i=0;i<count;i++){
          const p=envelope.pages[i];
          const length=Math.min(envelope.pageSize,envelope.total-i*envelope.pageSize);
          if(!p || p.number!==i+1 || p.total!==envelope.total ||
             p.next!==(i+1<count?i+2:null) || !Array.isArray(p.records) ||
             p.records.length!==length) return fail;
          records.push(...p.records);
        }
        return classifyCheckCollection(expected,{complete:true,total:envelope.total,records});
      }
      const page={number:1,total:1,next:null,records:[checkReceipt]};
      const pages={total:1,pageSize:1,pages:[page]};
      assert.deepEqual(classifyCheckPages(checkExpected,pages),
        {receiptMatches:true,signedAccepted:false,bypassAuthorized:false,recommendation:'full'});
      const twoPages={total:2,pageSize:1,pages:[
        {...page,total:2,next:2},{...page,number:2,total:2}]};
      for(const envelope of [
        null,{...pages,pages:[]},{...pages,pageSize:0},{...pages,pageSize:101},
        {...pages,pages:[{...page,next:2}]},
        {...pages,pages:[{...page,total:2}]},
        {...pages,pages:[{...page,number:2}]},
        {...pages,pages:[{...page,records:[]}]},
        {...twoPages,pages:[twoPages.pages[0]]},
        {...twoPages,pages:[{...twoPages.pages[0],next:null},twoPages.pages[1]]},
        {...twoPages,pages:[twoPages.pages[0],twoPages.pages[0]]},
        {...twoPages,pages:[...twoPages.pages].reverse()},
        twoPages
      ]) assert.deepEqual(classifyCheckPages(checkExpected,envelope),
        {receiptMatches:false,signedAccepted:false,bypassAuthorized:false,recommendation:'full'});
      console.log('Synthetic pagination envelope: contiguous pages, totals and terminal links required; no API authentication');

      // Rollback restores bytes, not the identity of a previous successful run.
      const rollbackHead=commit(graphDir(graphEntries('old')),graphHead,'rollback to original tree');
      assert.notEqual(rollbackHead,graphBase);
      assert.equal(str(['rev-parse',rollbackHead+'^{tree}']),
        str(['rev-parse',graphBase+'^{tree}']));
      const rollbackExpected={...checkExpected,head:rollbackHead,runId:203,attempt:1};
      const rollbackReceipt={...rollbackExpected,status:'completed',conclusion:'success'};
      const rollbackPages={...pages,pages:[{...page,records:[rollbackReceipt]}]};
      const rollbackFail={receiptMatches:false,signedAccepted:false,bypassAuthorized:false,recommendation:'full'};
      assert.deepEqual(classifyCheckPages(rollbackExpected,rollbackPages),
        {...rollbackFail,receiptMatches:true});
      for(const stale of [
        {...rollbackReceipt,head:graphBase},
        {...rollbackReceipt,head:graphHead},
        {...rollbackReceipt,runId:checkExpected.runId},
        {...rollbackReceipt,attempt:checkExpected.attempt},
        {...rollbackReceipt,conclusion:'cancelled'}
      ]) assert.deepEqual(classifyCheckPages(rollbackExpected,
        {...pages,pages:[{...page,records:[stale]}]}),rollbackFail);
      console.log('Synthetic rollback: restored tree cannot reuse historical check identity; no signed acceptance');

      // Synthetic configuration snapshot must bind the check to the reviewed
      // repository, workflow bytes and target base, not just a display name.
      function classifyBoundCheck(expected, config, envelope) {
        const fail={receiptMatches:false,signedAccepted:false,bypassAuthorized:false,recommendation:'full'};
        const keys=['repository','base','workflowBlob'];
        if (!expected || !config || config.verified!==true ||
            typeof expected.repository!=='string' || !expected.repository ||
            ![expected.base,expected.workflowBlob].every(x=>typeof x==='string' && /^[0-9a-f]{40}$/.test(x) && !/^0+$/.test(x)) ||
            !keys.every(k=>Object.hasOwn(config,k) && config[k]===expected[k]) ||
            !['appId','workflowId','name'].every(k=>Object.hasOwn(config,k) && config[k]===expected[k])) return fail;
        return classifyCheckPages(expected,envelope);
      }
      const boundExpected={...checkExpected,repository:'synthetic/repo',base:graphBase,workflowBlob:'a'.repeat(40)};
      const boundConfig={...boundExpected,verified:true};
      assert.deepEqual(classifyBoundCheck(boundExpected,boundConfig,pages),{...rollbackFail,receiptMatches:true});
      for(const patch of [{repository:'other/repo'},{base:graphHead},{workflowBlob:'b'.repeat(40)},
        {workflowBlob:undefined},{appId:102},{workflowId:304},{verified:false},{verified:undefined}]) {
        assert.deepEqual(classifyBoundCheck(boundExpected,{...boundConfig,...patch},pages),rollbackFail);
      }
      assert.deepEqual(classifyBoundCheck(boundExpected,Object.create(boundConfig),pages),rollbackFail);
      assert.deepEqual(classifyBoundCheck(boundExpected,boundConfig,rollbackPages),rollbackFail);
      console.log('Synthetic required configuration binding: stale base, workflow bytes and producer rejected; no authenticated configuration proof');

      // Bind each synthetic receipt to its own provenance, not merely the
      // configuration snapshot. Matching metadata is not authentication.
      function classifyProvenanceBoundCheck(expected, config, envelope) {
        const fail={receiptMatches:false,signedAccepted:false,bypassAuthorized:false,recommendation:'full'};
        const keys=['repository','base','workflowBlob','head','appId','workflowId','runId','attempt','name'];
        const owns=(o,k)=>o!=null && Object.hasOwn(o,k);
        if (!keys.every(k=>owns(expected,k)) || !owns(config,'verified') ||
            !Array.isArray(envelope?.pages)) return fail;
        for(const p of envelope.pages) {
          if(!Array.isArray(p?.records)) return fail;
          for(const record of p.records) {
            if(!keys.every(k=>owns(record,k) && record[k]===expected[k]) ||
               !['status','conclusion'].every(k=>owns(record,k))) return fail;
          }
        }
        return classifyBoundCheck(expected,config,envelope);
      }
      const provenanceReceipt={...boundExpected,status:'completed',conclusion:'success'};
      const provenancePages=record=>({...pages,pages:[{...page,records:[record]}]});
      assert.deepEqual(classifyProvenanceBoundCheck(boundExpected,boundConfig,provenancePages(provenanceReceipt)),
        {...rollbackFail,receiptMatches:true});
      for(const patch of [{repository:'other/repo'},{base:graphHead},{workflowBlob:'b'.repeat(40)},
        {head:twinHead},{appId:102},{workflowId:304},{runId:201},{attempt:1},{conclusion:'cancelled'}]) {
        assert.deepEqual(classifyProvenanceBoundCheck(boundExpected,boundConfig,
          provenancePages({...provenanceReceipt,...patch})),rollbackFail);
      }
      for(const key of ['repository','base','workflowBlob','status','conclusion']) {
        const missing={...provenanceReceipt}; delete missing[key];
        assert.deepEqual(classifyProvenanceBoundCheck(boundExpected,boundConfig,provenancePages(missing)),rollbackFail);
      }
      assert.deepEqual(classifyProvenanceBoundCheck(boundExpected,boundConfig,
        provenancePages(Object.create(provenanceReceipt))),rollbackFail);
      assert.deepEqual(classifyProvenanceBoundCheck(boundExpected,boundConfig,pages),rollbackFail);
      console.log('Synthetic receipt provenance binding: mixed repository, base, workflow and execution identity rejected; no authentication or bypass');

      // Synthetic JSON envelope fields must be own data properties.
      function classifyPlainReceipt(expected,config,envelope) {
        const own=(o,keys)=>o!=null && keys.every(k=>{
          const d=Object.getOwnPropertyDescriptor(o,k);
          return d && Object.hasOwn(d,'value');
        });
        if(!own(envelope,['total','pageSize','pages']) || !Array.isArray(envelope.pages)) return rollbackFail;
        for(const p of envelope.pages) {
          if(!own(p,['number','total','next','records']) || !Array.isArray(p.records)) return rollbackFail;
          for(const record of p.records) {
            if(!own(record,['repository','base','workflowBlob','head','appId','workflowId','runId','attempt','name','status','conclusion'])) return rollbackFail;
          }
        }
        return classifyProvenanceBoundCheck(expected,config,envelope);
      }
      const plainPages=provenancePages(provenanceReceipt);
      assert.deepEqual(classifyPlainReceipt(boundExpected,boundConfig,plainPages),{...rollbackFail,receiptMatches:true});
      assert.deepEqual(classifyPlainReceipt(boundExpected,boundConfig,Object.create(plainPages)),rollbackFail);
      assert.deepEqual(classifyPlainReceipt(boundExpected,boundConfig,{...plainPages,pages:[Object.create(plainPages.pages[0])]}),rollbackFail);
      const accessorPage={...plainPages.pages[0]};
      Object.defineProperty(accessorPage,'next',{get(){throw new Error('must not read accessor');}});
      assert.deepEqual(classifyPlainReceipt(boundExpected,boundConfig,{...plainPages,pages:[accessorPage]}),rollbackFail);
      console.log('Synthetic envelope: inherited and accessor fields rejected; no authentication or bypass');

      assert.throws(()=>collect(multiBase,deleted));
      console.log('Native multi-path receipt agreement: complete, reordered, partial and deletion cases');
      const executable=commit(tree(blob('after'),'100755'),root,'executable');
      assert.throws(()=>collect(base,executable));
      console.log('Native consolidated receipt fixture: ancestry, name/raw diff and independent tree lookup agree; no release authority');
    }finally{rmSync(dir,{recursive:true,force:true});}
  }

  console.log('Synthetic receipt agreement: endpoint, path and tree-pin consistency; native integration and closure unresolved');
}

// Source review at the historical census commit. The scanner reads these
// three files explicitly and also discovers inputs with directory walks.
{
  const dependencies = [
    ['components/MerchantPanel.js', '22e4d0810603bc0322904573cb5fe0c14bad1f88'],
    ['pages/town/[id].js', 'c66508b798645e189bb900e63bc17b85b8662e10'],
    ['supabase/advance_all_characters_v3.sql', 'da0f39e320075ed1859a3ffaf41cd892e7d47387'],
  ];
  const record = (path, blob) => ({
    path, blob, mode: '100644', reviewed: true, edges: [], unresolved: [],
    dynamicUnknown: false, generatedUnknown: false,
  });
  const censusRecord = {
    ...record(census, '1e9dc33a3f782271447e443dce65642a5daf6a7f'),
    edges: dependencies.map(([path]) => path),
    dynamicUnknown: true,
  };
  const input = {
    cwd: process.cwd(),
    commit: '881b9fb08e7cad2ef49dde32014346882dcdaa86',
    tree: '45f62013cb9cd49dbba9381f29c7320b446baa34',
    roots: [census],
    records: [censusRecord, ...dependencies.map(([path, blob]) => record(path, blob))],
  };
  const result = readDependencyEvidence(input);
  assert.deepEqual(result.nodes, input.records);
  assert.deepEqual(result.issues, [{ kind: 'dynamic-edge', path: census }]);
  assert.equal(result.inventoryValid, false);
  assert.equal(result.closureProven, false);
  assert.equal(result.bypassAuthorized, false);
  assert.equal(result.recommendation, 'full');

  // The bracketed route resolves literally. Omitting it leaves a missing edge.
  const omitted = readDependencyEvidence({
    ...input,
    records: input.records.filter(node => node.path !== 'pages/town/[id].js'),
  });
  assert.deepEqual(omitted.issues, [
    { kind: 'dynamic-edge', path: census },
    { kind: 'missing-edge-target', path: census, target: 'pages/town/[id].js' },
  ]);
  assert.equal(omitted.recommendation, 'full');
  console.log('Pinned census dependency slice: 4 blobs bound; directory walks unresolved');
}

// Compare the census scanner's directory traversal with the historical Git subtrees.
const codeSuffix = /\.(?:js|jsx|ts|tsx|mjs)$/;
const traversalPins = [
  ['utils', '7f17ccc8b4c3ebcf83c837623313d5b6090ed9de', 118],
  ['components', '0506d34e7c8d8aa8da6addf21d75bef20c014cb0', 165],
  ['pages', 'e6c1af80a4e50c602fd506fe0411ab0d98df010f', 30],
  ['sql', 'b23375ca1fda0c62bd97705a0bc15b3998c87868', 271, /\.sql$/],
  ['supabase', 'fbb741ab0434313eec28a29ff1c61f94c4a5579d', 3, /\.sql$/],
];
const traversalTree = '45f62013cb9cd49dbba9381f29c7320b446baa34';
const traversalCommit = '881b9fb08e7cad2ef49dde32014346882dcdaa86';
const scannerBlob = '1e9dc33a3f782271447e443dce65642a5daf6a7f';
const inventoryHash = paths => createHash('sha256').update(JSON.stringify(paths)).digest('hex');
const actualReceipts = [];
const expectedReceipts = [];
const traversalRecords = [];
assert.equal(custodyGit(['rev-parse', traversalCommit + ':' + census]).trim(), scannerBlob);
const hashBlob = bytes => createHash('sha1')
  .update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
assert.equal(hashBlob(readFileSync(census)), scannerBlob);
for (const [directory, subtree, count, eligible = codeSuffix] of traversalPins) {
  const excludedDirectories = new Set(['node_modules', '.next']);
  assert.equal(custodyGit(['rev-parse', traversalCommit + ':' + directory]).trim(), subtree);
  const expected = new Map();
  const modes = new Map();
  for (const row of custodyGit(['ls-tree', '-r', '-z', subtree]).split('\0').filter(Boolean)) {
    const [metadata, relative] = row.split('\t');
    if (!eligible.test(relative) ||
        relative.split('/').slice(0, -1).some(part => excludedDirectories.has(part))) continue;
    const [mode, type, blob] = metadata.split(' ');
    assert.ok(['100644', '100755'].includes(mode) && type === 'blob', relative);
    expected.set(directory + '/' + relative, blob);
    modes.set(directory + '/' + relative, mode);
  }

  const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (excludedDirectories.has(entry.name)) return [];
    const path = dir + '/' + entry.name;
    if (entry.isDirectory()) return walk(path);
    if (!eligible.test(entry.name)) return [];
    assert.ok(entry.isFile(), path);
    return [path];
  });
  const actual = walk(directory).sort();
  assert.equal(expected.size, count);
  assert.deepEqual(actual, [...expected.keys()].sort());
  const observed = actual.map(path => {
    const blob = hashBlob(readFileSync(path));
    assert.equal(blob, expected.get(path), path);
    traversalRecords.push({
      path, blob, mode: modes.get(path), reviewed: true, edges: [], unresolved: [],
      dynamicUnknown: false, generatedUnknown: false,
    });
    return [path, blob];
  });
  const receipt = { commit: traversalCommit, scannerBlob, directory, subtree, count };
  actualReceipts.push({ ...receipt, digest: inventoryHash(observed) });
  expectedReceipts.push({ ...receipt, digest: inventoryHash([...expected].sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0)) });
  console.log('Pinned census ' + directory + ' traversal: ' + count + ' paths and blobs agree');
}

// Resolve only this pinned scanner's directory inventory. Release decisions
// still require independent evidence of runtime closure and required status.
function assessCensusTraversal(receipts) {
  const byDirectory = new Map();
  if (Array.isArray(receipts) && receipts.length === expectedReceipts.length) {
    for (let i = 0; i < receipts.length; i++) {
      const receipt = Object.getOwnPropertyDescriptor(receipts, i)?.value;
      if (!receipt || typeof receipt !== 'object' || Array.isArray(receipt)) break;
      const directory = Object.getOwnPropertyDescriptor(receipt, 'directory')?.value;
      if (typeof directory !== 'string' || byDirectory.has(directory)) break;
      byDirectory.set(directory, receipt);
    }
  }
  const complete = byDirectory.size === expectedReceipts.length &&
    expectedReceipts.every(expected => {
      const observed = byDirectory.get(expected.directory);
      return observed && Object.entries(expected).every(([key, value]) =>
        Object.getOwnPropertyDescriptor(observed, key)?.value === value);
    });
  return {
    directoryWalksResolved: complete,
    dynamicUnknown: !complete,
    closureProven: false,
    bypassAuthorized: false,
    recommendation: 'full',
  };
}

const completeTraversal = assessCensusTraversal(actualReceipts);
assert.deepEqual(completeTraversal, {
  directoryWalksResolved: true, dynamicUnknown: false,
  closureProven: false, bypassAuthorized: false, recommendation: 'full',
});
const [firstReceipt, ...remainingReceipts] = actualReceipts;
for (const receipts of [
  remainingReceipts,
  [remainingReceipts[0], ...remainingReceipts],
  ...['commit', 'scannerBlob', 'subtree', 'count', 'digest'].map(key =>
    [{ ...firstReceipt, [key]: null }, ...remainingReceipts]),
]) {
  assert.deepEqual(assessCensusTraversal(receipts), {
    directoryWalksResolved: false, dynamicUnknown: true,
    closureProven: false, bypassAuthorized: false, recommendation: 'full',
  });
}
console.log('Pinned census traversal evidence: 5 directories bound; 7 invalid receipts rejected');

// Bind the observed files as byte inputs to this scanner. The scanner reads
// their contents without evaluating them as programs.
// The pinned scanner declares its explicit byte inputs as a JSON object.
const scannerSource = readFileSync(census, 'utf8');
const [, explicitPinText] = /^const must=(\{[^}]*\});$/m.exec(scannerSource) ?? [];
assert.ok(explicitPinText, 'Pinned scanner explicit input declarations missing');
const explicitPins = Object.entries(JSON.parse(explicitPinText));
assert.equal(explicitPins.length, 11);
const observedTraversalBlobs = new Map(traversalRecords.map(({ path, blob }) => [path, blob]));
for (const [path, blob] of explicitPins) {
  assert.equal(observedTraversalBlobs.get(path), blob, 'Explicit scanner input: ' + path);
}

function assessPinnedCensusDependencies(receipts, records = traversalRecords) {
  const traversal = assessCensusTraversal(receipts);
  const unexpected = records.filter(record => !observedTraversalBlobs.has(record.path));
  const result = readDependencyEvidence({
    cwd: process.cwd(),
    commit: traversalCommit,
    tree: traversalTree,
    roots: [census],
    records: [{
      path: census, blob: scannerBlob, mode: '100644', reviewed: true,
      edges: traversalRecords.map(record => record.path),
      unresolved: [],
      dynamicUnknown: traversal.dynamicUnknown, generatedUnknown: false,
    }, ...records.filter(record => observedTraversalBlobs.has(record.path))],
  });
  for (const { path } of unexpected) {
    result.issues.push({ kind: 'unexpected-traversal-record', path });
  }
  return { ...result, inventoryValid: result.inventoryValid && unexpected.length === 0 };
}

const censusTraceDir = mkdtempSync(join(tmpdir(), 'c34-census-git-trace-'));
const censusTracePath = join(censusTraceDir, 'git.trace');
const previousCensusTrace = process.env.GIT_TRACE;
let traversalDependencies;
let censusGitCommands;
try {
  process.env.GIT_TRACE = censusTracePath;
  traversalDependencies = assessPinnedCensusDependencies(actualReceipts);
  censusGitCommands = readFileSync(censusTracePath, 'utf8').split('\n')
    .filter(line => line.includes('built-in: git '));
} finally {
  if (previousCensusTrace === undefined) delete process.env.GIT_TRACE;
  else process.env.GIT_TRACE = previousCensusTrace;
  rmSync(censusTraceDir, { recursive: true, force: true });
}
const censusBlobCount = new Set(traversalDependencies.nodes.map(({ blob }) => blob)).size;
const censusBatches = censusGitCommands.filter(line => line.includes('cat-file') && line.includes('--batch-check'));
assert.equal(censusBlobCount, 587);
assert.equal(censusBatches.length, 1);
assert.equal(censusGitCommands.length, 4, 'Three additional commands verify commit and tree identity');
console.log('Pinned census Git trace: ' + censusBlobCount + ' unique blobs in one batch, ' +
  censusGitCommands.length + ' total Git commands (590 before batching)');
assert.equal(traversalDependencies.inventoryValid, true);
assert.equal(traversalDependencies.nodes[0].edges.length, 587);
assert.deepEqual(traversalDependencies.issues, []);
const wrongScannerReceipts = actualReceipts.map(receipt => ({
  ...receipt, scannerBlob: '0'.repeat(40),
}));
const missingInput = 'pages/town/[id].js';
const missingInputDependencies = assessPinnedCensusDependencies(actualReceipts,
  traversalRecords.filter(record => record.path !== missingInput));
assert.equal(missingInputDependencies.inventoryValid, false);
assert.deepEqual(missingInputDependencies.issues, [
  { kind: 'missing-edge-target', path: census, target: missingInput },
]);
const replacementBlob = observedTraversalBlobs.get('pages/admin.js');
assert.match(replacementBlob, /^[0-9a-f]{40}$/);
assert.notEqual(replacementBlob, observedTraversalBlobs.get(missingInput));
const driftedInputDependencies = assessPinnedCensusDependencies(actualReceipts,
  traversalRecords.map(record => record.path === missingInput
    ? { ...record, blob: replacementBlob }
    : record));
assert.equal(driftedInputDependencies.inventoryValid, false);
assert.deepEqual(driftedInputDependencies.issues, [
  { kind: 'path-pin-mismatch', path: missingInput },
  { kind: 'missing-edge-target', path: census, target: missingInput },
]);
const missingTraversedInput = 'utils/applyVariants.js';
assert.ok(observedTraversalBlobs.has(missingTraversedInput));
assert.ok(!explicitPins.some(([path]) => path === missingTraversedInput));
const missingTraversedDependencies = assessPinnedCensusDependencies(actualReceipts,
  traversalRecords.filter(record => record.path !== missingTraversedInput));
assert.equal(missingTraversedDependencies.inventoryValid, false);
assert.deepEqual(missingTraversedDependencies.issues, [
  { kind: 'missing-edge-target', path: census, target: missingTraversedInput },
]);
const outsidePath = 'package.json';
const outsideBlob = '36ece2419cb3647051b9e3fe24ce60e51f0b10c0';
assert.equal(custodyGit(['rev-parse', traversalCommit + ':' + outsidePath]).trim(), outsideBlob);
const outsideRecord = {
  path: outsidePath, blob: outsideBlob, mode: '100644', reviewed: true,
  edges: [], unresolved: [], dynamicUnknown: false, generatedUnknown: false,
};
const extraInputDependencies = assessPinnedCensusDependencies(actualReceipts, [
  ...traversalRecords, outsideRecord,
]);
assert.equal(extraInputDependencies.inventoryValid, false);
assert.deepEqual(extraInputDependencies.issues, [{ kind: 'unexpected-traversal-record', path: outsidePath }]);
assert.deepEqual(extraInputDependencies.nodes, traversalDependencies.nodes);
const substitutedRecords = traversalRecords.map(record =>
  record.path === missingTraversedInput ? outsideRecord : record);
assert.equal(substitutedRecords.length, traversalRecords.length);
const substitutedDependencies = assessPinnedCensusDependencies(actualReceipts, substitutedRecords);
assert.equal(substitutedDependencies.inventoryValid, false);
assert.deepEqual(substitutedDependencies.issues, [
  { kind: 'missing-edge-target', path: census, target: missingTraversedInput },
  { kind: 'unexpected-traversal-record', path: outsidePath },
]);
assert.deepEqual(substitutedDependencies.nodes, missingTraversedDependencies.nodes);
const duplicateRecord = traversalRecords.find(record => record.path === 'pages/admin.js');
assert.ok(duplicateRecord);
const duplicateRecords = traversalRecords.map(record =>
  record.path === missingTraversedInput ? duplicateRecord : record);
assert.equal(duplicateRecords.length, traversalRecords.length);
const duplicateDependencies = assessPinnedCensusDependencies(actualReceipts, duplicateRecords);
assert.equal(duplicateDependencies.inventoryValid, false);
assert.deepEqual(duplicateDependencies.issues, [
  { kind: 'ambiguous-input' },
  { kind: 'missing-edge-target', path: census, target: missingTraversedInput },
]);
const nodesByPath = result => new Map(result.nodes.map(node => [node.path, node]));
assert.equal(duplicateDependencies.nodes.length, missingTraversedDependencies.nodes.length);
assert.deepEqual(nodesByPath(duplicateDependencies), nodesByPath(missingTraversedDependencies));
const relabeledReceipts = [{ ...remainingReceipts[0], directory: firstReceipt.directory }, ...remainingReceipts];
assert.deepEqual(relabeledReceipts.map(receipt => receipt.directory),
  actualReceipts.map(receipt => receipt.directory));
const unknownDirectory = 'docs';
assert.ok(actualReceipts.every(receipt => receipt.directory !== unknownDirectory));
const extraDirectoryReceipts = [
  ...actualReceipts, { ...firstReceipt, directory: unknownDirectory },
];
const reorderedDependencies = assessPinnedCensusDependencies(
  [...actualReceipts].reverse(), [...traversalRecords].reverse());
assert.equal(reorderedDependencies.inventoryValid, true);
assert.deepEqual(reorderedDependencies.issues, []);
assert.equal(reorderedDependencies.nodes.length, traversalDependencies.nodes.length);
assert.deepEqual(nodesByPath(reorderedDependencies), nodesByPath(traversalDependencies));
for (const result of [
  traversalDependencies, missingInputDependencies, driftedInputDependencies,
  missingTraversedDependencies, extraInputDependencies, substitutedDependencies, duplicateDependencies,
  reorderedDependencies,
]) {
  assert.equal(result.closureProven, false);
  assert.equal(result.bypassAuthorized, false);
  assert.equal(result.recommendation, 'full');
}
console.log('Pinned census dependency adapter: 587 file edges bound');
console.log('Pinned census explicit inputs: 11 pins matched; missing input rejected');
console.log('Pinned census explicit input drift: wrong existing blob rejected at its exact path');
console.log('Pinned census traversal-only omission: valid receipts cannot mask a missing edge');
console.log('Pinned census traversal scope: tracked input outside traversal rejected');
console.log('Pinned census traversal substitution: unchanged count cannot mask a missing edge');
console.log('Pinned census duplicate record: unchanged count cannot mask an omitted dependency');
console.log('Pinned census reordered inventory: dependency set and fallback preserved');
const sparseReceipts = [...actualReceipts];
delete sparseReceipts[0];
const accessorReceipt = {
  ...firstReceipt,
  get digest() { assert.fail('Receipt accessor must not run'); },
};

const inheritedFieldCases = ['directory', 'digest'].map(key => {
  const receipt = Object.assign(Object.create({ [key]: firstReceipt[key] }), firstReceipt);
  delete receipt[key];
  assert.equal(receipt[key], firstReceipt[key]);
  assert.equal(Object.hasOwn(receipt, key), false);
  return ['inherited ' + key, [receipt, ...remainingReceipts]];
});

const receiptsWithInheritedEntry = [...actualReceipts];
delete receiptsWithInheritedEntry[0];
const receiptArrayPrototype = Object.create(Array.prototype);
Object.defineProperty(receiptArrayPrototype, '0', { value: firstReceipt });
Object.setPrototypeOf(receiptsWithInheritedEntry, receiptArrayPrototype);
assert.equal(receiptsWithInheritedEntry[0], firstReceipt);
assert.equal(Object.hasOwn(receiptsWithInheritedEntry, 0), false);

const receiptsWithIndexGetter = [...actualReceipts];
let indexGetterCalls = 0;
Object.defineProperty(receiptsWithIndexGetter, '0', {
  get() {
    indexGetterCalls++;
    return firstReceipt;
  },
});

const rejectedReceiptCases = [
  ['wrong scanner blob', wrongScannerReceipts],
  ['relabeled directory', relabeledReceipts],
  ['unknown directory', extraDirectoryReceipts],
  ['null container', null],
  ['non-array container', {}],
  ['sparse array', sparseReceipts],
  ['null entry', [null, ...remainingReceipts]],
  ['numeric entry', [42, ...remainingReceipts]],
  ['digest accessor', [accessorReceipt, ...remainingReceipts]],
  ...inheritedFieldCases,
  ['inherited array entry', receiptsWithInheritedEntry],
  ['array index accessor', receiptsWithIndexGetter],
];
for (const [name, receipts] of rejectedReceiptCases) {
  const { nodes, ...result } = assessPinnedCensusDependencies(receipts);
  assert.deepEqual(result, {
    commit: traversalCommit, tree: traversalTree,
    inventoryValid: false,
    issues: [{ kind: 'dynamic-edge', path: census }],
    closureProven: false,
    bypassAuthorized: false,
    recommendation: 'full',
  }, name);
}
assert.equal(indexGetterCalls, 0);
console.log('Pinned census receipt regressions: ' + rejectedReceiptCases.length + ' rejected cases retained full fallback');


// Include the scanner itself alongside every observed file dependency.
const historicalDependencyPaths = new Set(traversalDependencies.nodes.map(node => node.path));
const changedHistoricalDependencies = historicalCensusDiff.changes
  .filter(({ path }) => historicalDependencyPaths.has(path));
assert.deepEqual(changedHistoricalDependencies, [{ path: census, status: 'modified' }]);
assert.equal(traversalDependencies.nodes[0].edges.includes(census), false);
assert.equal(traversalDependencies.closureProven, false);
assert.equal(traversalDependencies.bypassAuthorized, false);
assert.equal(traversalDependencies.recommendation, 'full');
console.log('Pinned historical census diff overlaps the scanner root; full fallback retained');


// This is a path comparison across pinned snapshots. It cannot establish
// runtime closure or authorize a change to required validation.
assert.equal(historicalWorkflowDiff.changes.length, 1);
assert.deepEqual(historicalWorkflowDiff.changes.filter(({ path }) => historicalDependencyPaths.has(path)), []);
assert.equal(traversalDependencies.inventoryValid, true);
assert.equal(traversalDependencies.closureProven, false);
assert.equal(traversalDependencies.bypassAuthorized, false);
assert.equal(traversalDependencies.recommendation, 'full');
console.log('Pinned workflow-only diff is disjoint from the census inventory; full fallback retained');


// The path-only comparison above cannot reuse census evidence across revisions.
function assessCensusDiffHead(diff) {
  const matches = diff.head === traversalCommit && diff.tree === traversalTree;
  // Head-only evidence cannot classify paths removed from the base.
  const hasCompleteHeadCoverage = Array.isArray(diff.changes) &&
    diff.changes.every(({ status }) => status === 'added' || status === 'modified');
  return {
    overlaps: matches && traversalDependencies.inventoryValid && hasCompleteHeadCoverage
      ? diff.changes.filter(({ path }) => historicalDependencyPaths.has(path))
      : null,
    closureProven: false,
    bypassAuthorized: false,
    recommendation: 'full',
  };
}

for (const [diff, overlaps] of [
  [historicalCensusDiff, changedHistoricalDependencies],
  [historicalWorkflowDiff, null],
  [{ ...historicalCensusDiff, head: historicalWorkflowDiff.head }, null],
  [{ ...historicalCensusDiff, tree: historicalWorkflowDiff.tree }, null],
]) {
  assert.deepEqual(assessCensusDiffHead(diff), {
    overlaps, closureProven: false, bypassAuthorized: false, recommendation: 'full',
  });
}
console.log('Pinned census diff binding: matching head accepted; three cross-revision cases rejected');


const truncatedCensusDiff = { ...historicalCensusDiff, changes: historicalCensusDiff.truncatedChanges };
assert.deepEqual(assessCensusDiffHead(truncatedCensusDiff), {
  overlaps: null, closureProven: false, bypassAuthorized: false, recommendation: 'full',
});
console.log('Pinned truncated census diff: matching head and tree leave overlap unresolved');


const censusDiffWithOmittedPath = { ...historicalCensusDiff, changes: historicalCensusDiff.omittedChanges };
assert.deepEqual(assessCensusDiffHead(censusDiffWithOmittedPath), {
  overlaps: null, closureProven: false, bypassAuthorized: false, recommendation: 'full',
});
console.log('Pinned census diff omission: undeclared missing scanner leaves overlap unresolved');


const censusByteInputDiff = { ...historicalCensusDiff, changes: historicalCensusDiff.inputChanges };
assert.deepEqual(assessCensusDiffHead(censusByteInputDiff), {
  overlaps: [{ path: 'utils/applyVariants.js', status: 'modified' }],
  closureProven: false, bypassAuthorized: false, recommendation: 'full',
});
console.log('Pinned census byte-input diff: verified overlap against a synthetic base');


const censusAddedInputDiff = { ...historicalCensusDiff, changes: historicalCensusDiff.addedInputChanges };
assert.deepEqual(assessCensusDiffHead(censusAddedInputDiff), {
  overlaps: [{ path: 'utils/applyVariants.js', status: 'added' }],
  closureProven: false, bypassAuthorized: false, recommendation: 'full',
});
console.log('Pinned census added-input diff: verified overlap against a synthetic base');


const censusRemovedInputDiff = { ...historicalCensusDiff, changes: historicalCensusDiff.removedInputChanges };
assert.ok(!historicalDependencyPaths.has(censusRemovedInputDiff.changes[0].path));
assert.deepEqual(assessCensusDiffHead(censusRemovedInputDiff), {
  overlaps: null, closureProven: false, bypassAuthorized: false, recommendation: 'full',
});
console.log('Pinned census removed-input diff: head-only evidence leaves overlap unresolved');


const censusRenameDiff = { ...historicalCensusDiff, changes: historicalCensusDiff.renameChanges };
assert.ok(historicalDependencyPaths.has(censusRenameDiff.changes[0].path));
assert.ok(!historicalDependencyPaths.has(censusRenameDiff.changes[1].path));
assert.deepEqual(assessCensusDiffHead(censusRenameDiff), {
  overlaps: null, closureProven: false, bypassAuthorized: false, recommendation: 'full',
});
console.log('Pinned census rename diff: removal and addition leave overlap unresolved');


const censusModeOnlyDiff = { ...historicalCensusDiff, changes: historicalCensusDiff.modeOnlyChanges };
assert.deepEqual(assessCensusDiffHead(censusModeOnlyDiff), {
  overlaps: null, closureProven: false, bypassAuthorized: false, recommendation: 'full',
});
console.log('Pinned census mode-only change: mismatched base identity leaves overlap unresolved');


const verifiedCensusModeDiff = { ...historicalCensusDiff, changes: historicalCensusDiff.verifiedModeChanges };
assert.deepEqual(assessCensusDiffHead(verifiedCensusModeDiff), {
  overlaps: [{ path: 'utils/applyVariants.js', status: 'modified' }],
  closureProven: false, bypassAuthorized: false, recommendation: 'full',
});
console.log('Pinned census executable-bit delta: verified mode-only overlap retains full fallback');
