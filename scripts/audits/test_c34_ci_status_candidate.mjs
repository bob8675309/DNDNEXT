// Research-only decision matrix. No workflow entry point consumes these decisions.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { blob, classify, job } from './test_c34_ci_filter_current_independent.mjs';

const workflow = readFileSync(new URL('./fixtures/c34-current-signed-workflow.yml.txt', import.meta.url));
const fixtureBlob = createHash('sha1').update('blob ' + workflow.length + '\0').update(workflow).digest('hex');
assert.equal(fixtureBlob, blob);
assert.equal(job, 'signed-real-original-research');

const ref = 'refs/heads/research/c34-clean-main-privacy-forge-joint-source-20261112';
const head = '1'.repeat(40);
const headTree = '2'.repeat(40);
const verifiedFixture = { commit: head, tree: headTree, inventoryValid: true, issues: [], closureProven: true };
const event = {
  event: 'pull_request', sameRepo: true, attempt: 1, cancelled: false, forcePush: false,
  baseStable: true, complete: true, workflowBlob: blob, head, headTree,
  total: 1, files: [{
    path: 'scripts/integration/c34/test_t46_p3_p4b_c2b13_merchant_writer_census.mjs',
    status: 'modified',
  }],
  dependencyEvidence: verifiedFixture,
};

// Keep the existing event/trust gate. For eligible work, the complete signed
// sequence remains the only acceptance path, even for an observed candidate.
function plan(input) {
  const decision = classify(input);
  return {
    job: decision.job,
    sourceOnlyCandidate: decision.sourceOnlyCandidate === true,
    signedSteps: input.cancelled === true ? 'cancelled' : decision.eligible ? 'full' : 'existing-gate',
    signedAcceptance: decision.signedAcceptance,
    bypassAuthorized: false,
  };
}

const { dependencyEvidence, ...eventWithoutEvidence } = event;
assert.deepEqual(plan(eventWithoutEvidence), {
  job, sourceOnlyCandidate: false, signedSteps: 'full', signedAcceptance: false, bypassAuthorized: false,
}, 'omitted evidence');

const cases = [
  ['same-repo PR observation', {}, 'full', true],
  ['research branch push observation', { event: 'push', ref }, 'full', true],
  ['docs observation', { files: [{ path: 'docs/a.md', status: 'modified' }] }, 'full', true],
  ['manual dispatch', { event: 'workflow_dispatch' }, 'full', false],
  ['rerun', { attempt: 2 }, 'full', false],
  ['truncated or unverified diff', { complete: false }, 'full', false],
  ['base drift', { baseStable: false }, 'full', false],
  ['explicit undefined evidence', { dependencyEvidence: undefined }, 'full', false],
  ['runtime closure unresolved', { dependencyEvidence: { ...verifiedFixture, closureProven: false } }, 'full', false],
  ['stale tree', { headTree: '3'.repeat(40) }, 'full', false],
  ['dependency edit', { files: [{ path: 'scripts/integration/c34/dependency.sql', status: 'modified' }] }, 'full', false],
  ['workflow drift', { workflowBlob: '4'.repeat(40) }, 'full', false],
  ['fork PR', { sameRepo: false }, 'existing-gate', false],
  ['other push ref', { event: 'push', ref: 'refs/heads/main' }, 'existing-gate', false],
  ['cancelled', { cancelled: true }, 'cancelled', false],
];
for (const [label, changes, signedSteps, sourceOnlyCandidate] of cases) {
  assert.deepEqual(plan({ ...event, ...changes }), {
    job, sourceOnlyCandidate, signedSteps, signedAcceptance: false, bypassAuthorized: false,
  }, label);
}
console.log('Status-preserving research matrix passed: ' + (cases.length + 1) + ' cases');
